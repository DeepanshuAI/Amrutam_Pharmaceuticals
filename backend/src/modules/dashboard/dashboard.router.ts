import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { getDashboardMetrics } from './dashboard.controller.js';

// ─────────────────────────────────────────────────────────────
// Dashboard Metrics Router — mounted at /api/v1/dashboard
// ─────────────────────────────────────────────────────────────
const dashboardRouter: Router = Router();

// Protected: Get dashboard stats
dashboardRouter.get('/metrics', authenticate, getDashboardMetrics);

export { dashboardRouter };
