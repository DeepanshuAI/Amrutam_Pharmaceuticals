import type { Role, UserStatus } from '@prisma/client';

// ─────────────────────────────────────────────────────────────
// Auth Module — Shared Types
// ─────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface SafeUser {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
  mfaEnabled: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  profile: SafeProfile | null;
}

export interface SafeProfile {
  id: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  gender: string | null;
  dateOfBirth: Date | null;
  profileImage: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  bio: string | null;
}

export interface AuthResponse {
  user: SafeUser;
  tokens: AuthTokens;
}

export interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: Role;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RefreshDto {
  refreshToken: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
}
