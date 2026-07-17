import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import * as authService from './auth.service.js';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from './auth.validator.js';
import { sendSuccess } from '../../utils/response.js';
import { AppError } from '../../middleware/errorHandler.js';

// ─────────────────────────────────────────────────────────────
// Request Meta Extraction
// ─────────────────────────────────────────────────────────────

const extractMeta = (req: Request) => ({
  ipAddress: (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? req.socket.remoteAddress,
  userAgent: req.headers['user-agent'],
});

// ─────────────────────────────────────────────────────────────
// Controller — thin layer, just parse → delegate → respond
// ─────────────────────────────────────────────────────────────

export const registerController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const dto = registerSchema.parse(req.body);
    const result = await authService.register(dto, extractMeta(req));
    sendSuccess(res, result, 'Registration successful', 201);
  } catch (err) {
    next(err instanceof ZodError ? err : err);
  }
};

export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const dto = loginSchema.parse(req.body);
    const result = await authService.login(dto, extractMeta(req));
    sendSuccess(res, result, 'Login successful');
  } catch (err) {
    next(err);
  }
};

export const refreshController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const dto = refreshSchema.parse(req.body);
    const tokens = await authService.refreshTokens(dto.refreshToken, extractMeta(req));
    sendSuccess(res, tokens, 'Tokens refreshed');
  } catch (err) {
    next(err);
  }
};

export const logoutController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    await authService.logout(req.user.sub, extractMeta(req));
    sendSuccess(res, null, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

export const getMeController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const user = await authService.getCurrentUser(req.user.sub);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
};

export const changePasswordController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const dto = changePasswordSchema.parse(req.body);
    await authService.changePassword(req.user.sub, dto, extractMeta(req));
    sendSuccess(res, null, 'Password changed successfully');
  } catch (err) {
    next(err);
  }
};

export const forgotPasswordController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const dto = forgotPasswordSchema.parse(req.body);
    const result = await authService.forgotPassword(dto, extractMeta(req));
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
};

export const resetPasswordController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const dto = resetPasswordSchema.parse(req.body);
    const result = await authService.resetPassword(dto, extractMeta(req));
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
};

export const updateProfileController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const dto = updateProfileSchema.parse(req.body);
    const result = await authService.updateProfile(req.user.sub, dto);
    sendSuccess(res, result, 'Profile updated successfully');
  } catch (err) {
    next(err);
  }
};

