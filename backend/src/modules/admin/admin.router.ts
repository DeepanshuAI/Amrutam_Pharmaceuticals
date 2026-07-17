import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import {
  getUsersController,
  getAuditLogsController,
} from './admin.controller.js';

// ─────────────────────────────────────────────────────────────
// Admin Utility Router — mounted at /api/v1/admin
// ─────────────────────────────────────────────────────────────
const adminRouter: Router = Router();

// List all registered accounts
adminRouter.get('/users', authenticate, authorize('ADMIN'), getUsersController);

// List all authentication/security audit entries
adminRouter.get('/audit-logs', authenticate, authorize('ADMIN'), getAuditLogsController);

export { adminRouter };
