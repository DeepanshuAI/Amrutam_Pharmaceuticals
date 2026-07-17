import { prisma } from '../../config/database.js';
import { AppError } from '../../middleware/errorHandler.js';
import { hashPassword, verifyPassword } from '../../utils/hash.js';
import { hashToken, generateJti, generateSecureToken } from '../../utils/crypto.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt.js';
import { logger } from '../../logger/index.js';
import * as authRepo from './auth.repository.js';
import type { AuthResponse, SafeUser } from './auth.types.js';
import type {
  RegisterInput,
  LoginInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from './auth.validator.js';
import type { Role, Gender } from '@prisma/client';

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes

// ─────────────────────────────────────────────────────────────
// Internal Helpers
// ─────────────────────────────────────────────────────────────

const generateTokenPair = (user: {
  id: string;
  email: string;
  role: Role;
}): { accessToken: string; refreshToken: string; refreshTokenHash: string } => {
  const jti = generateJti();
  const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
  const refreshToken = signRefreshToken({ sub: user.id, jti });
  const refreshTokenHash = hashToken(refreshToken);
  return { accessToken, refreshToken, refreshTokenHash };
};

type Meta = { ipAddress?: string | undefined; userAgent?: string | undefined };

// ─────────────────────────────────────────────────────────────
// Register
// ─────────────────────────────────────────────────────────────

export const register = async (dto: RegisterInput, meta: Meta): Promise<AuthResponse> => {
  const existing = await authRepo.findUserByEmail(dto.email);
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_TAKEN');
  }

  const passwordHash = await hashPassword(dto.password);

  const user = await authRepo.createUser({
    email: dto.email,
    passwordHash,
    role: dto.role as Role,
    firstName: dto.firstName,
    lastName: dto.lastName,
  });

  const { accessToken, refreshToken, refreshTokenHash } = generateTokenPair(user);
  await authRepo.updateRefreshTokenHash(user.id, refreshTokenHash);

  await authRepo.createAuditLog({
    userId: user.id,
    action: 'REGISTER',
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
  });

  logger.info({ userId: user.id, email: user.email }, 'User registered');
  return { user, tokens: { accessToken, refreshToken } };
};

// ─────────────────────────────────────────────────────────────
// Login
// ─────────────────────────────────────────────────────────────

export const login = async (dto: LoginInput, meta: Meta): Promise<AuthResponse> => {
  const user = await authRepo.findUserByEmail(dto.email);

  if (!user) {
    await hashPassword(dto.password); // constant-time side-effect
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    throw new AppError(
      `Account is temporarily locked. Try again in ${minutesLeft} minutes.`,
      423,
      'ACCOUNT_LOCKED',
    );
  }

  if (user.status === 'SUSPENDED') {
    throw new AppError('This account has been suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  if (user.status === 'INACTIVE') {
    throw new AppError('This account is inactive', 403, 'ACCOUNT_INACTIVE');
  }

  const isValidPassword = await verifyPassword(dto.password, user.passwordHash);

  if (!isValidPassword) {
    const newFailedCount = user.failedLoginAttempts + 1;
    const shouldLock = newFailedCount >= MAX_FAILED_ATTEMPTS;
    const lockUntil = shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : undefined;

    await authRepo.incrementFailedAttempts(user.id, lockUntil);

    await authRepo.createAuditLog({
      userId: user.id,
      action: shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
      ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
      ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
      metadata: { failedAttempts: newFailedCount },
    });

    if (shouldLock) {
      throw new AppError('Too many failed attempts. Account locked for 30 minutes.', 423, 'ACCOUNT_LOCKED');
    }

    const remaining = MAX_FAILED_ATTEMPTS - newFailedCount;
    throw new AppError(
      `Invalid email or password. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      401,
      'INVALID_CREDENTIALS',
    );
  }

  const { accessToken, refreshToken, refreshTokenHash } = generateTokenPair({
    id: user.id,
    email: user.email,
    role: user.role,
  });

  await authRepo.updateRefreshTokenHash(user.id, refreshTokenHash);
  await authRepo.updateLastLogin(user.id);

  await authRepo.createAuditLog({
    userId: user.id,
    action: 'LOGIN',
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
  });

  logger.info({ userId: user.id }, 'User logged in');

  const safeUser = await authRepo.findUserById(user.id);
  if (!safeUser) throw new AppError('User not found after login', 500, 'INTERNAL_ERROR');

  return { user: safeUser, tokens: { accessToken, refreshToken } };
};

// ─────────────────────────────────────────────────────────────
// Refresh Tokens
// ─────────────────────────────────────────────────────────────

export const refreshTokens = async (
  incomingRefreshToken: string,
  meta: Meta,
): Promise<{ accessToken: string; refreshToken: string }> => {
  let payload: { sub: string };

  try {
    payload = verifyRefreshToken(incomingRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const rawUser = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true, status: true, refreshTokenHash: true },
  });

  if (!rawUser?.refreshTokenHash) {
    throw new AppError('Refresh token has been revoked', 401, 'REFRESH_TOKEN_REVOKED');
  }

  if (rawUser.status !== 'ACTIVE') {
    throw new AppError('Account is not active', 403, 'ACCOUNT_INACTIVE');
  }

  const incomingHash = hashToken(incomingRefreshToken);
  if (incomingHash !== rawUser.refreshTokenHash) {
    await authRepo.updateRefreshTokenHash(rawUser.id, null);
    throw new AppError(
      'Refresh token reuse detected. All sessions invalidated.',
      401,
      'TOKEN_REUSE',
    );
  }

  const { accessToken, refreshToken: newRefreshToken, refreshTokenHash } = generateTokenPair({
    id: rawUser.id,
    email: rawUser.email,
    role: rawUser.role,
  });

  await authRepo.updateRefreshTokenHash(rawUser.id, refreshTokenHash);

  await authRepo.createAuditLog({
    userId: rawUser.id,
    action: 'REFRESH_TOKEN',
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
  });

  return { accessToken, refreshToken: newRefreshToken };
};

// ─────────────────────────────────────────────────────────────
// Logout
// ─────────────────────────────────────────────────────────────

export const logout = async (userId: string, meta: Meta): Promise<void> => {
  await authRepo.updateRefreshTokenHash(userId, null);

  await authRepo.createAuditLog({
    userId,
    action: 'LOGOUT',
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
  });

  logger.info({ userId }, 'User logged out');
};

// ─────────────────────────────────────────────────────────────
// Get Current User
// ─────────────────────────────────────────────────────────────

export const getCurrentUser = async (userId: string): Promise<SafeUser> => {
  const user = await authRepo.findUserById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  return user;
};

// ─────────────────────────────────────────────────────────────
// Change Password
// ─────────────────────────────────────────────────────────────

export const changePassword = async (
  userId: string,
  dto: ChangePasswordInput,
  meta: Meta,
): Promise<void> => {
  const rawUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  if (!rawUser) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  const isValid = await verifyPassword(dto.currentPassword, rawUser.passwordHash);
  if (!isValid) throw new AppError('Current password is incorrect', 400, 'INCORRECT_PASSWORD');

  const newHash = await hashPassword(dto.newPassword);
  await authRepo.updatePassword(userId, newHash);

  await authRepo.createAuditLog({
    userId,
    action: 'CHANGE_PASSWORD',
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
  });

  logger.info({ userId }, 'Password changed');
};

// ─────────────────────────────────────────────────────────────
// Forgot Password (architecture-ready)
// ─────────────────────────────────────────────────────────────

export const forgotPassword = async (
  dto: ForgotPasswordInput,
  meta: Meta,
): Promise<{ message: string }> => {
  const user = await authRepo.findUserByEmail(dto.email);

  if (!user) {
    return { message: 'If this email is registered, a reset link has been sent.' };
  }

  const resetToken = generateSecureToken(32);
  void hashToken(resetToken); // will be stored in DB in Phase 3

  await authRepo.createAuditLog({
    userId: user.id,
    action: 'FORGOT_PASSWORD',
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
  });

  logger.info({ userId: user.id }, 'Password reset requested');
  return { message: 'If this email is registered, a reset link has been sent.' };
};

// ─────────────────────────────────────────────────────────────
// Reset Password (stub)
// ─────────────────────────────────────────────────────────────

export const resetPassword = async (
  _dto: ResetPasswordInput,
  _meta: Meta,
): Promise<{ message: string }> => {
  throw new AppError(
    'Password reset via email is not yet configured.',
    501,
    'NOT_IMPLEMENTED',
  );
};

// ─────────────────────────────────────────────────────────────
// Update Profile
// ─────────────────────────────────────────────────────────────

export const updateProfile = async (
  userId: string,
  dto: UpdateProfileInput,
): Promise<SafeUser> => {
  const user = await authRepo.findUserById(userId);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  // Parse dateOfBirth string to Date object if provided
  const dateOfBirth = dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined;

  const updatedUser = await authRepo.updateProfile(userId, {
    firstName: dto.firstName,
    lastName: dto.lastName,
    phoneNumber: dto.phoneNumber,
    gender: dto.gender as Gender | undefined,
    dateOfBirth,
    address: dto.address,
    city: dto.city,
    state: dto.state,
    country: dto.country,
    postalCode: dto.postalCode,
    bio: dto.bio,
  });

  logger.info({ userId }, 'User profile updated');
  return updatedUser;
};

