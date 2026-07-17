import { Router } from 'express';
import { healthRouter } from '../modules/health/health.router.js';
import { authRouter } from '../modules/auth/auth.router.js';
import { doctorRouter, adminDoctorRouter } from '../modules/doctors/doctor.router.js';
import appointmentRouter, {
  doctorAppointmentRouter,
  adminAppointmentRouter,
} from '../modules/appointments/appointment.router.js';
import { prescriptionRouter } from '../modules/prescriptions/prescription.router.js';
import { adminRouter } from '../modules/admin/admin.router.js';
import { dashboardRouter } from '../modules/dashboard/dashboard.router.js';

// ─────────────────────────────────────────────────────────────
// Root API Router — /api/v1
// ─────────────────────────────────────────────────────────────

const apiRouter: Router = Router();

// System
apiRouter.use('/health', healthRouter);

// Identity & Auth
apiRouter.use('/auth', authRouter);

// Doctor Module
apiRouter.use('/doctors', doctorRouter);
apiRouter.use('/admin/doctors', adminDoctorRouter);

// Appointment Booking Engine
apiRouter.use('/bookings', appointmentRouter);
apiRouter.use('/doctor/appointments', doctorAppointmentRouter);
apiRouter.use('/admin/appointments', adminAppointmentRouter);

// Prescriptions & Admin management
apiRouter.use('/prescriptions', prescriptionRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/dashboard', dashboardRouter);

export { apiRouter };

