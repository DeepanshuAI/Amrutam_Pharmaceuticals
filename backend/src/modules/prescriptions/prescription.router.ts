import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import {
  getPrescriptionsController,
  createPrescriptionController,
} from './prescription.controller.js';

// ─────────────────────────────────────────────────────────────
// Prescriptions Router — mounted at /api/v1/prescriptions
// ─────────────────────────────────────────────────────────────
const prescriptionRouter: Router = Router();

// Protected: Get patient or doctor prescriptions
prescriptionRouter.get('/', authenticate, getPrescriptionsController);

// Protected: Create prescription (Doctor only)
prescriptionRouter.post('/', authenticate, authorize('DOCTOR'), createPrescriptionController);

export { prescriptionRouter };
