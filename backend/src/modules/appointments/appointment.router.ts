import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { idempotencyMiddleware } from '../../middleware/idempotency';
import * as ctrl from './appointment.controller';

const router = Router();

// ── Patient Routes ─────────────────────────────────────────────────
// POST /bookings — requires Idempotency-Key + PATIENT role
router.post(
  '/',
  authenticate,
  authorize('PATIENT'),
  idempotencyMiddleware(),
  ctrl.createBooking
);

// GET /bookings/me — patient's own appointments
router.get('/me', authenticate, authorize('PATIENT'), ctrl.getMyAppointments);

// GET /bookings/:id
router.get('/:id', authenticate, ctrl.getAppointmentById);

// POST /bookings/:id/payment — move to PAYMENT_PENDING
router.post('/:id/payment', authenticate, authorize('PATIENT'), ctrl.initiatePayment);

// POST /bookings/:id/confirm — move to CONFIRMED (payment stub)
router.post('/:id/confirm', authenticate, authorize('PATIENT'), ctrl.confirmBooking);

// DELETE /bookings/:id — cancel (patient or doctor can cancel)
router.delete('/:id', authenticate, ctrl.cancelBooking);

// POST /bookings/:id/reschedule
router.post(
  '/:id/reschedule',
  authenticate,
  authorize('PATIENT'),
  idempotencyMiddleware(),
  ctrl.rescheduleBooking
);

export default router;

// ── Doctor sub-router (mounted separately at /doctor/appointments) ──
export const doctorAppointmentRouter = Router();

doctorAppointmentRouter.get('/', authenticate, authorize('DOCTOR'), ctrl.getDoctorAppointments);
doctorAppointmentRouter.patch('/:id/start', authenticate, authorize('DOCTOR'), ctrl.startConsultation);
doctorAppointmentRouter.patch('/:id/complete', authenticate, authorize('DOCTOR'), ctrl.completeConsultation);

// ── Admin sub-router (mounted at /admin/appointments) ──────────────
export const adminAppointmentRouter = Router();

adminAppointmentRouter.get('/', authenticate, authorize('ADMIN'), ctrl.getAllAppointments);
adminAppointmentRouter.get('/analytics', authenticate, authorize('ADMIN'), ctrl.getAnalytics);
