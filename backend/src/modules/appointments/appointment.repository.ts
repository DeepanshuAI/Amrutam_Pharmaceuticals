/**
 * Appointment Repository
 * Core data-access layer for the booking engine.
 *
 * CRITICAL: lockAndReserveSlot uses raw SQL SELECT ... FOR UPDATE NOWAIT
 * to prevent race conditions. This MUST be called inside a Prisma transaction.
 */

import { PrismaClient, AppointmentStatus, SlotStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import type { AdminFiltersInput } from './appointment.validator';

// ── Slot locking ──────────────────────────────────────────────────

/**
 * Lock a slot row with FOR UPDATE NOWAIT and flip its status.
 * Throws immediately if the row is already locked by another transaction.
 * Must be called inside a Prisma interactive transaction (tx).
 */
export async function lockAndReserveSlot(
  slotId: string,
  tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>
) {
  // Raw SQL: SELECT the row and immediately lock it (no waiting allowed)
  const rows = await tx.$queryRaw<Array<{ id: string; status: string; doctor_id: string; start_time: Date; end_time: Date }>>`
    SELECT id, status, "doctorId" as doctor_id, "startTime" as start_time, "endTime" as end_time
    FROM "AvailabilitySlot"
    WHERE id = ${slotId}
    FOR UPDATE NOWAIT
  `;

  if (rows.length === 0) {
    throw Object.assign(new Error('Slot not found'), { code: 'SLOT_NOT_FOUND', statusCode: 404 });
  }

  const slot = rows[0]!;

  if (slot.status !== SlotStatus.AVAILABLE) {
    throw Object.assign(
      new Error(`Slot is not available (current status: ${slot.status})`),
      { code: 'SLOT_NOT_AVAILABLE', statusCode: 409 }
    );
  }

  // Atomically flip to RESERVED
  await tx.$executeRaw`
    UPDATE "AvailabilitySlot" SET status = 'RESERVED', "updatedAt" = NOW()
    WHERE id = ${slotId}
  `;

  return slot;
}

// ── Create Appointment (inside tx) ───────────────────────────────

export async function createAppointmentInTx(
  data: {
    patientId: string;
    doctorId: string;
    slotId: string;
    notes?: string;
    idempotencyKey?: string;
    scheduledStart: Date;
    scheduledEnd: Date;
  },
  tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>
) {
  return tx.appointment.create({
    data: {
      patientId: data.patientId,
      doctorId: data.doctorId,
      slotId: data.slotId,
      ...(data.notes !== undefined && { notes: data.notes }),
      ...(data.idempotencyKey !== undefined && { idempotencyKey: data.idempotencyKey }),
      scheduledStart: data.scheduledStart,
      scheduledEnd: data.scheduledEnd,
      status: AppointmentStatus.RESERVED,
    },
    include: {
      patient: { include: { profile: true } },
      doctor: true,
      slot: true,
    },
  });
}

// ── Read ─────────────────────────────────────────────────────────

export async function findAppointmentById(id: string) {
  return prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: { include: { profile: true } },
      doctor: true,
      slot: true,
    },
  });
}

export async function findPatientAppointments(patientId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [appointments, total] = await Promise.all([
    prisma.appointment.findMany({
      where: { patientId },
      orderBy: { scheduledStart: 'desc' },
      skip,
      take: limit,
      include: {
        doctor: true,
        slot: true,
      },
    }),
    prisma.appointment.count({ where: { patientId } }),
  ]);
  return { appointments, total, page, limit };
}

export async function findDoctorAppointments(doctorId: string, page = 1, limit = 50) {
  const skip = (page - 1) * limit;
  const now = new Date();
  const [today, upcoming, total] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        doctorId,
        scheduledStart: {
          gte: new Date(now.setHours(0, 0, 0, 0)),
          lte: new Date(new Date().setHours(23, 59, 59, 999)),
        },
        status: { in: [AppointmentStatus.CONFIRMED, AppointmentStatus.CONSULTATION_STARTED] },
      },
      orderBy: { scheduledStart: 'asc' },
      include: { patient: { include: { profile: true } }, slot: true },
    }),
    prisma.appointment.findMany({
      where: {
        doctorId,
        scheduledStart: { gt: new Date() },
        status: { in: [AppointmentStatus.CONFIRMED, AppointmentStatus.RESERVED, AppointmentStatus.PAYMENT_PENDING] },
      },
      orderBy: { scheduledStart: 'asc' },
      skip,
      take: limit,
      include: { patient: { include: { profile: true } }, slot: true },
    }),
    prisma.appointment.count({ where: { doctorId } }),
  ]);
  return { today, upcoming, total };
}

export async function getAdminAppointments(filters: AdminFiltersInput) {
  const { status, doctorId, patientId, from, to, page, limit } = filters;
  const skip = (page - 1) * limit;

  const where: Prisma.AppointmentWhereInput = {
    ...(status !== undefined && { status }),
    ...(doctorId !== undefined && { doctorId }),
    ...(patientId !== undefined && { patientId }),
    ...(from !== undefined || to !== undefined
      ? {
          scheduledStart: {
            ...(from !== undefined && { gte: new Date(from) }),
            ...(to !== undefined && { lte: new Date(to) }),
          },
        }
      : {}),
  };

  const [appointments, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      orderBy: { scheduledStart: 'desc' },
      skip,
      take: limit,
      include: {
        patient: { include: { profile: true } },
        doctor: true,
        slot: true,
      },
    }),
    prisma.appointment.count({ where }),
  ]);

  return { appointments, total, page, limit };
}

// ── Status Transitions ────────────────────────────────────────────

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
  extra?: {
    paymentReference?: string;
    cancellationReason?: string;
  }
) {
  const timestamps: Record<string, Date> = {};
  const now = new Date();

  if (status === AppointmentStatus.CONFIRMED) timestamps['confirmedAt'] = now;
  if (status === AppointmentStatus.CONSULTATION_STARTED) timestamps['startedAt'] = now;
  if (status === AppointmentStatus.COMPLETED) timestamps['completedAt'] = now;
  if (status === AppointmentStatus.CANCELLED) timestamps['cancelledAt'] = now;

  return prisma.appointment.update({
    where: { id },
    data: {
      status,
      ...timestamps,
      ...(extra?.paymentReference !== undefined && { paymentReference: extra.paymentReference }),
      ...(extra?.cancellationReason !== undefined && { cancellationReason: extra.cancellationReason }),
    },
    include: {
      patient: { include: { profile: true } },
      doctor: true,
      slot: true,
    },
  });
}

/**
 * Release a RESERVED slot back to AVAILABLE.
 * Called by the 10-minute timeout job when payment is not completed.
 */
export async function releaseExpiredReservation(appointmentId: string) {
  return prisma.$transaction(async (tx) => {
    const appt = await tx.appointment.findUnique({ where: { id: appointmentId } });
    if (!appt || appt.status !== AppointmentStatus.RESERVED) return null;

    await tx.appointment.update({
      where: { id: appointmentId },
      data: { status: AppointmentStatus.CANCELLED, cancelledAt: new Date(), cancellationReason: 'Reservation timeout' },
    });

    await tx.availabilitySlot.update({
      where: { id: appt.slotId },
      data: { status: SlotStatus.AVAILABLE },
    });

    return appt;
  });
}

/**
 * Release a slot back to AVAILABLE (used on cancellation from any state)
 */
export async function releaseSlot(slotId: string) {
  return prisma.availabilitySlot.update({
    where: { id: slotId },
    data: { status: SlotStatus.AVAILABLE },
  });
}

// ── Analytics ─────────────────────────────────────────────────────

export async function getAnalytics() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(todayStart);
  weekStart.setDate(todayStart.getDate() - 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    bookingsToday,
    bookingsThisWeek,
    bookingsThisMonth,
    totalConfirmed,
    totalCancelled,
    activeDoctors,
    activePatients,
    statusCounts,
  ] = await Promise.all([
    prisma.appointment.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.appointment.count({ where: { createdAt: { gte: weekStart } } }),
    prisma.appointment.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.appointment.count({ where: { status: AppointmentStatus.CONFIRMED } }),
    prisma.appointment.count({ where: { status: AppointmentStatus.CANCELLED } }),
    prisma.doctor.count({ where: { verified: true } }),
    prisma.appointment.findMany({
      where: { status: { not: AppointmentStatus.CANCELLED } },
      select: { patientId: true },
      distinct: ['patientId'],
    }),
    prisma.appointment.groupBy({ by: ['status'], _count: { status: true } }),
  ]);

  const total = totalConfirmed + totalCancelled;
  const cancellationRate = total > 0 ? Math.round((totalCancelled / total) * 100 * 10) / 10 : 0;

  const statusDistribution: Record<string, number> = {};
  for (const row of statusCounts) {
    statusDistribution[row.status] = row._count.status;
  }

  return {
    bookingsToday,
    bookingsThisWeek,
    bookingsThisMonth,
    cancellationRate,
    activeDoctors,
    activePatients: activePatients.length,
    statusDistribution,
  };
}
