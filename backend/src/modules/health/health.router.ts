import { Router } from 'express';
import { healthCheck } from './health.controller.js';

// ─────────────────────────────────────────────────────────────
// Health Router
// Mounted at /health by the main application router.
// ─────────────────────────────────────────────────────────────

const healthRouter: Router = Router();

healthRouter.get('/', healthCheck);

export { healthRouter };
