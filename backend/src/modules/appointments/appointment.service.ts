/**
 * Appointment Service — Booking Engine Core
 *
 * DESIGN:
 * - bookSlot() uses a Serializable Prisma transaction + row-level FOR UPDATE NOWAIT
 * - Retries up to MAX_RETRIES times on serialization errors with exponential backoff
 * - Schedules a 10-minute BullMQ job to release RESERVED slots if payment isn't confirmed
 * - All state transitions are validated against an explicit FSM
 */

import { AppointmentStatus, SlotStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';
import { logger } from '../../logger/index';
import { queueService } from '../../services/queue.service';
import { notificationService } from '../../services/notification.service';
import * as repo from './appointment.repository';
import type { CreateBookingDto, CancelBookingDto, RescheduleBookingDto } from './appointment.types';

// ── Constants ─────────────────────────────────────────────────────
const RESERVATION_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 50;

// ── Serialization error detection ─────────────────────────────────
const POSTGRES_LOCK_NOT_AVAILABLE = '55P03';    // lock_not_available (NOWAIT)
const POSTGRES_SERIALIZATION_FAILURE = '40001'; // serialization_failure

function isRetryableError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const code = (err.meta as Record<string, unknown> | undefined)?.['code'];
    return code === POSTGRES_LOCK_NOT_AVAILABLE || code === POSTGRES_SERIALIZATION_FAILURE;
  }
  // Raw postgres errors come through as native errors with a .code property
  const code = (err as Record<string, unknown>)['code'];
  return code === POSTGRES_LOCK_NOT_AVAILABLE || code === POSTGRES_SERIALIZATION_FAILURE;
}

// ── Queue job registration ─────────────────────────────────────────
queueService.registerHandler('reservationTimeout', async (data) => {
  const { appointmentId } = data as { appointmentId: string };
  const released = await repo.releaseExpiredReservation(appointmentId);
  if (released) {
    const appointment = await repo.findAppointmentById(appointmentId);
    if (appointment) {
      await notificationService.sendReservationExpiredNotice(appointment as Parameters<typeof notificationService.sendReservationExpiredNotice>[0]);
    }
    logger.info({ appointmentId }, 'Reservation expired — slot released');
  }
});

// ── State Machine ─────────────────────────────────────────────────
const VALID_TRANSITIONS: Partial<Record<AppointmentStatus, AppointmentStatus[]>> = {
  [AppointmentStatus.RESERVED]:             [AppointmentStatus.PAYMENT_PENDING, AppointmentStatus.CANCELLED],
  [AppointmentStatus.PAYMENT_PENDING]:      [AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED],
  [AppointmentStatus.CONFIRMED]:            [AppointmentStatus.CONSULTATION_STARTED, AppointmentStatus.CANCELLED],
  [AppointmentStatus.CONSULTATION_STARTED]: [AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED],
  [AppointmentStatus.COMPLETED]:            [],
  [AppointmentStatus.CANCELLED]:            [],
};

function assertValidTransition(from: AppointmentStatus, to: AppointmentStatus) {
  const allowed = VALID_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `Invalid status transition: ${from} → ${to}`,
      422,
      'INVALID_STATUS_TRANSITION'
    );
  }
}

// ── Core Booking ─────────────────────────────────────────────────

/**
 * Book a slot for a patient.
 * Implements: Serializable transaction + FOR UPDATE NOWAIT + retry on failure
 */
export async function bookSlot(
  patientId: string,
  dto: CreateBookingDto,
  idempotencyKey?: string
) {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const appointment = await prisma.$transaction(
        async (tx) => {
          // 1. Lock the slot — throws immediately if locked or not AVAILABLE
          const slot = await repo.lockAndReserveSlot(dto.slotId, tx);

          // 2. Get doctor ID from slot
          const slotFull = await tx.availabilitySlot.findUnique({ where: { id: dto.slotId } });
          if (!slotFull) throw new AppError('Slot not found', 404, 'SLOT_NOT_FOUND');

          // 3. Create the appointment record in the same transaction
          return repo.createAppointmentInTx(
            {
              patientId,
              doctorId: slotFull.doctorId,
              slotId: dto.slotId,
              ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
              ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
              scheduledStart: slot.start_time,
              scheduledEnd: slot.end_time,
            },
            tx
          );
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 5000 }
      );

      // 4. Schedule the 10-minute reservation timeout job
      await queueService.addJob(
        'reservationTimeout',
        { appointmentId: appointment.id },
        { delay: RESERVATION_TIMEOUT_MS }
      );

      logger.info({ appointmentId: appointment.id, attempt }, 'Slot booked successfully');
      return appointment;

    } catch (err: unknown) {
      lastError = err;

      // If slot isn't available or not found — don't retry
      const errCode = (err as Record<string, unknown>)['code'];
      if (errCode === 'SLOT_NOT_AVAILABLE' || errCode === 'SLOT_NOT_FOUND') throw err;

      if (isRetryableError(err) && attempt < MAX_RETRIES) {
        const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1);
        logger.warn({ attempt, delay, err }, 'Booking tx serialization failure — retrying');
        await new Promise(r => setTimeout(r, delay));
        continue;
      }

      // Non-retryable or exhausted retries
      break;
    }
  }

  // Translate lock errors to 409 Conflict
  if (isRetryableError(lastError)) {
    throw new AppError('Slot is currently being booked by another user. Please try again.', 409, 'SLOT_CONFLICT');
  }

  throw lastError;
}

// ── Payment ───────────────────────────────────────────────────────

export async function initiatePayment(appointmentId: string, patientId: string) {
  const appt = await repo.findAppointmentById(appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
  if (appt.patientId !== patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

  assertValidTransition(appt.status, AppointmentStatus.PAYMENT_PENDING);

  return repo.updateAppointmentStatus(appointmentId, AppointmentStatus.PAYMENT_PENDING);
}

export async function confirmBooking(
  appointmentId: string,
  patientId: string,
  paymentReference: string
) {
  const appt = await repo.findAppointmentById(appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
  if (appt.patientId !== patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

  assertValidTransition(appt.status, AppointmentStatus.CONFIRMED);

  // Update slot to BOOKED
  await prisma.availabilitySlot.update({
    where: { id: appt.slotId },
    data: { status: SlotStatus.BOOKED },
  });

  const updated = await repo.updateAppointmentStatus(appointmentId, AppointmentStatus.CONFIRMED, {
    paymentReference,
  });

  // Fire notifications asynchronously
  notificationService
    .sendBookingConfirmation(updated as Parameters<typeof notificationService.sendBookingConfirmation>[0])
    .catch(err => logger.error({ err }, 'Notification failed'));

  return updated;
}

// ── Cancellation ─────────────────────────────────────────────────

export async function cancelBooking(
  appointmentId: string,
  userId: string,
  dto: CancelBookingDto
) {
  const appt = await repo.findAppointmentById(appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
  if (appt.patientId !== userId && appt.doctor.userId !== userId) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  assertValidTransition(appt.status, AppointmentStatus.CANCELLED);

  // Release the slot
  await repo.releaseSlot(appt.slotId);

  const updated = await repo.updateAppointmentStatus(
    appointmentId,
    AppointmentStatus.CANCELLED,
    dto.reason !== undefined ? { cancellationReason: dto.reason } : {}
  );

  notificationService
    .sendCancellationNotice(
      updated as Parameters<typeof notificationService.sendCancellationNotice>[0],
      dto.reason
    )
    .catch(err => logger.error({ err }, 'Notification failed'));

  return updated;
}

// ── Reschedule ────────────────────────────────────────────────────

export async function rescheduleBooking(
  appointmentId: string,
  patientId: string,
  dto: RescheduleBookingDto
) {
  // Cancel existing, book new — atomically
  const appt = await repo.findAppointmentById(appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
  if (appt.patientId !== patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

  assertValidTransition(appt.status, AppointmentStatus.CANCELLED);

  // Perform inside a serializable transaction
  const [, newAppointment] = await prisma.$transaction(
    async (_tx) => {
      // Release old slot
      await repo.releaseSlot(appt.slotId);
      await repo.updateAppointmentStatus(appointmentId, AppointmentStatus.CANCELLED, {
        cancellationReason: 'Rescheduled by patient',
      });

      // Book new slot
      return [null, await bookSlot(patientId, { slotId: dto.newSlotId, ...(dto.notes !== undefined ? { notes: dto.notes } : {}) })];
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  return newAppointment;
}

// ── Doctor Consultation Controls ──────────────────────────────────

export async function startConsultation(appointmentId: string, doctorUserId: string) {
  const appt = await repo.findAppointmentById(appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
  if (appt.doctor.userId !== doctorUserId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

  assertValidTransition(appt.status, AppointmentStatus.CONSULTATION_STARTED);

  const updated = await repo.updateAppointmentStatus(appointmentId, AppointmentStatus.CONSULTATION_STARTED);

  notificationService
    .sendConsultationStartedAlert(updated as Parameters<typeof notificationService.sendConsultationStartedAlert>[0])
    .catch(() => null);

  return updated;
}

export async function completeConsultation(appointmentId: string, doctorUserId: string) {
  const appt = await repo.findAppointmentById(appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
  if (appt.doctor.userId !== doctorUserId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

  assertValidTransition(appt.status, AppointmentStatus.COMPLETED);

  const updated = await repo.updateAppointmentStatus(appointmentId, AppointmentStatus.COMPLETED);

  notificationService
    .sendConsultationCompletedNotice(updated as Parameters<typeof notificationService.sendConsultationCompletedNotice>[0])
    .catch(() => null);

  return updated;
}
