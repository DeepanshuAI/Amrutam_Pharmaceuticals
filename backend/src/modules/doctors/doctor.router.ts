import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import {
  getDoctorDetailsController,
  updateProfileController,
  searchDoctorsController,
  getAvailabilityController,
  createAvailabilityController,
  updateAvailabilityController,
  deleteAvailabilityController,
  verifyDoctorController,
} from './doctor.controller.js';

// ─────────────────────────────────────────────────────────────
// Doctor Router — mounted at /api/v1/doctors
// ─────────────────────────────────────────────────────────────
const doctorRouter: Router = Router();

// Public doctor endpoints
doctorRouter.get('/', searchDoctorsController); // Maps GET /api/v1/doctors to search
doctorRouter.get('/search', searchDoctorsController); // Extra alias
doctorRouter.get('/:id', getDoctorDetailsController); // GET /api/v1/doctors/:id

// Protected Doctor-only scheduling endpoints
doctorRouter.put('/profile', authenticate, authorize('DOCTOR'), updateProfileController);
doctorRouter.post('/availability', authenticate, authorize('DOCTOR'), createAvailabilityController);
doctorRouter.get('/availability', authenticate, authorize('DOCTOR'), getAvailabilityController);
doctorRouter.patch('/availability/:id', authenticate, authorize('DOCTOR'), updateAvailabilityController);
doctorRouter.delete('/availability/:id', authenticate, authorize('DOCTOR'), deleteAvailabilityController);

// ─────────────────────────────────────────────────────────────
// Admin Doctor Router — mounted at /api/v1/admin/doctors
// ─────────────────────────────────────────────────────────────
const adminDoctorRouter: Router = Router();

adminDoctorRouter.patch('/:id/verify', authenticate, authorize('ADMIN'), verifyDoctorController);

export { doctorRouter, adminDoctorRouter };
