import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authRateLimiter, passwordResetRateLimiter } from '../../middleware/rateLimiter.js';
import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  getMeController,
  changePasswordController,
  forgotPasswordController,
  resetPasswordController,
  updateProfileController,
} from './auth.controller.js';

// ─────────────────────────────────────────────────────────────
// Auth Router
// All routes mounted at /api/v1/auth
// ─────────────────────────────────────────────────────────────

const authRouter: Router = Router();

// Public routes (rate-limited)
authRouter.post('/register', authRateLimiter, registerController);
authRouter.post('/login', authRateLimiter, loginController);
authRouter.post('/refresh', authRateLimiter, refreshController);
authRouter.post('/forgot-password', passwordResetRateLimiter, forgotPasswordController);
authRouter.post('/reset-password', passwordResetRateLimiter, resetPasswordController);

// Protected routes
authRouter.post('/logout', authenticate, logoutController);
authRouter.get('/me', authenticate, getMeController);
authRouter.post('/change-password', authenticate, changePasswordController);
authRouter.put('/profile', authenticate, updateProfileController);

export { authRouter };
