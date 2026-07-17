import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../middleware/errorHandler';
import {
  createBookingSchema,
  confirmBookingSchema,
  cancelBookingSchema,
  rescheduleBookingSchema,
  adminFiltersSchema,
} from './appointment.validator';
import * as service from './appointment.service';
import * as repo from './appointment.repository';
import type { Role } from '@prisma/client';

// Use the same shape the authenticate middleware sets
interface AuthRequest extends Request {
  user?: { sub: string; email: string; role: Role; iat: number; exp: number };
  idempotencyKey?: string;
}

type Handler = (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;

// Wrap controller so Express accepts it without AuthRequest type mismatch
const h = (fn: Handler) => (req: Request, res: Response, next: NextFunction) =>
  fn(req as AuthRequest, res, next);

// ── Patient Endpoints ─────────────────────────────────────────────

export const createBooking = h(async (req, res, next) => {
  try {
    const patientId = req.user!.sub;
    const dto = createBookingSchema.parse(req.body);
    const appointment = await service.bookSlot(
      patientId,
      { slotId: dto.slotId, ...(dto.notes !== undefined ? { notes: dto.notes } : {}) },
      req.idempotencyKey
    );
    res.status(201).json({
      success: true,
      data: appointment,
      message: 'Slot reserved. Complete payment within 10 minutes.',
    });
  } catch (err) { next(err); }
});

export const initiatePayment = h(async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const appointment = await service.initiatePayment(id, req.user!.sub);
    res.json({ success: true, data: appointment, message: 'Payment initiated' });
  } catch (err) { next(err); }
});

export const confirmBooking = h(async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const dto = confirmBookingSchema.parse(req.body);
    const appointment = await service.confirmBooking(id, req.user!.sub, dto.paymentReference);
    res.json({ success: true, data: appointment, message: 'Booking confirmed' });
  } catch (err) { next(err); }
});

export const getMyAppointments = h(async (req, res, next) => {
  try {
    const patientId = req.user!.sub;
    const page = parseInt((req.query['page'] as string) ?? '1');
    const limit = parseInt((req.query['limit'] as string) ?? '20');
    const result = await repo.findPatientAppointments(patientId, page, limit);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

export const cancelBooking = h(async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const dto = cancelBookingSchema.parse(req.body || {});
    const cancelDto = dto.reason !== undefined ? { reason: dto.reason } : {};
    const appointment = await service.cancelBooking(id, req.user!.sub, cancelDto);
    res.json({ success: true, data: appointment, message: 'Appointment cancelled' });
  } catch (err) { next(err); }
});

export const rescheduleBooking = h(async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const dto = rescheduleBookingSchema.parse(req.body);
    const rescheduleDto = {
      newSlotId: dto.newSlotId,
      ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
    };
    const appointment = await service.rescheduleBooking(id, req.user!.sub, rescheduleDto);
    res.json({ success: true, data: appointment, message: 'Appointment rescheduled' });
  } catch (err) { next(err); }
});

export const getAppointmentById = h(async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const appt = await repo.findAppointmentById(id);
    if (!appt) throw new AppError('Appointment not found', 404, 'APPOINTMENT_NOT_FOUND');
    res.json({ success: true, data: appt });
  } catch (err) { next(err); }
});

// ── Doctor Endpoints ──────────────────────────────────────────────

export const getDoctorAppointments = h(async (req, res, next) => {
  try {
    const { prisma } = await import('../../config/database.js');
    const doctorProfile = await prisma.doctor.findUnique({ where: { userId: req.user!.sub } });
    if (!doctorProfile) throw new AppError('Doctor profile not found', 404, 'DOCTOR_NOT_FOUND');
    const result = await repo.findDoctorAppointments(doctorProfile.id);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

export const startConsultation = h(async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const appointment = await service.startConsultation(id, req.user!.sub);
    res.json({ success: true, data: appointment, message: 'Consultation started' });
  } catch (err) { next(err); }
});

export const completeConsultation = h(async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const appointment = await service.completeConsultation(id, req.user!.sub);
    res.json({ success: true, data: appointment, message: 'Consultation completed' });
  } catch (err) { next(err); }
});

// ── Admin Endpoints ───────────────────────────────────────────────

export const getAllAppointments = h(async (req, res, next) => {
  try {
    const filters = adminFiltersSchema.parse(req.query);
    const result = await repo.getAdminAppointments(filters);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

export const getAnalytics = h(async (_req, res, next) => {
  try {
    const analytics = await repo.getAnalytics();
    res.json({ success: true, data: analytics });
  } catch (err) { next(err); }
});
