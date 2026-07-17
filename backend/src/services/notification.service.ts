/**
 * Notification Service — async fire-and-forget notifications
 * In Phase 4 all notifications are logged via Pino.
 * Phase 5 wires real transports (nodemailer, Twilio, FCM).
 */

import { logger } from '../logger/index';
import type { Appointment, User, Doctor, Profile } from '@prisma/client';

type AppointmentWithRelations = Appointment & {
  patient: User & { profile: Profile | null };
  doctor: Doctor;
};

// ── Templates ────────────────────────────────────────────────────
function formatAppointmentTime(date: Date) {
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// ── Public API ────────────────────────────────────────────────────
export const notificationService = {
  /**
   * Booking confirmed — notify patient + doctor
   */
  async sendBookingConfirmation(appointment: AppointmentWithRelations) {
    const patientName = `${appointment.patient.profile?.firstName ?? ''} ${appointment.patient.profile?.lastName ?? ''}`.trim();
    const startTime = formatAppointmentTime(appointment.scheduledStart);

    logger.info(
      {
        channel: 'EMAIL',
        to: appointment.patient.email,
        subject: 'Appointment Confirmed — Amrutam',
        body: `Dear ${patientName}, your appointment on ${startTime} is confirmed. Booking ID: ${appointment.id}`,
      },
      '[NOTIFY] Booking confirmation sent to patient'
    );

    logger.info(
      {
        channel: 'EMAIL',
        to: appointment.doctor.userId,
        subject: 'New Appointment — Amrutam',
        body: `You have a new appointment with ${patientName} on ${startTime}.`,
      },
      '[NOTIFY] Booking alert sent to doctor'
    );

    // Audit
    logger.info({ appointmentId: appointment.id, event: 'BOOKING_CONFIRMED' }, '[AUDIT] Appointment confirmed');
  },

  /**
   * Appointment cancelled
   */
  async sendCancellationNotice(appointment: AppointmentWithRelations, reason?: string | null) {
    const patientName = `${appointment.patient.profile?.firstName ?? ''} ${appointment.patient.profile?.lastName ?? ''}`.trim();
    const startTime = formatAppointmentTime(appointment.scheduledStart);

    logger.info(
      {
        channel: 'EMAIL',
        to: appointment.patient.email,
        subject: 'Appointment Cancelled — Amrutam',
        body: `Dear ${patientName}, your appointment on ${startTime} has been cancelled. Reason: ${reason ?? 'Not specified'}`,
      },
      '[NOTIFY] Cancellation notice sent'
    );

    logger.info({ appointmentId: appointment.id, event: 'APPOINTMENT_CANCELLED', reason }, '[AUDIT] Appointment cancelled');
  },

  /**
   * Reservation expired (slot released back to AVAILABLE)
   */
  async sendReservationExpiredNotice(appointment: AppointmentWithRelations) {
    logger.warn(
      {
        channel: 'EMAIL',
        to: appointment.patient.email,
        subject: 'Reservation Expired — Amrutam',
        body: `Your slot reservation for ${formatAppointmentTime(appointment.scheduledStart)} expired. Please book again.`,
      },
      '[NOTIFY] Reservation expired'
    );

    logger.info({ appointmentId: appointment.id, event: 'RESERVATION_EXPIRED' }, '[AUDIT] Reservation timed out');
  },

  /**
   * Consultation started
   */
  async sendConsultationStartedAlert(appointment: AppointmentWithRelations) {
    logger.info({ appointmentId: appointment.id, event: 'CONSULTATION_STARTED' }, '[AUDIT] Consultation started');
  },

  /**
   * Consultation completed
   */
  async sendConsultationCompletedNotice(appointment: AppointmentWithRelations) {
    const patientName = `${appointment.patient.profile?.firstName ?? ''} ${appointment.patient.profile?.lastName ?? ''}`.trim();

    logger.info(
      {
        channel: 'EMAIL',
        to: appointment.patient.email,
        subject: 'Consultation Completed — Rate your experience',
        body: `Dear ${patientName}, your consultation is complete. Please rate your experience.`,
      },
      '[NOTIFY] Consultation completed notice sent'
    );

    logger.info({ appointmentId: appointment.id, event: 'CONSULTATION_COMPLETED' }, '[AUDIT] Consultation completed');
  },
};
