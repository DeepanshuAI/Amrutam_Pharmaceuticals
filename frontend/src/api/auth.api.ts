import { apiClient } from './client.js';
import type { ApiSuccessResponse } from '../types/index.js';

// ─────────────────────────────────────────────────────────────
// Auth API Types
// ─────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  emailVerified: boolean;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  profile: {
    id: string;
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
    gender: string | null;
    dateOfBirth: string | null;
    profileImage: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    postalCode: string | null;
    bio: string | null;
  } | null;
  doctor?: {
    id: string;
    specialization: string;
    qualifications: string;
    yearsOfExperience: number;
    consultationFee: number;
    biography: string | null;
    clinicName: string | null;
    consultationMode: string;
    languages: string[];
    averageRating: number;
    totalReviews: number;
    verified: boolean;
  } | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: 'PATIENT' | 'DOCTOR';
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

// ─────────────────────────────────────────────────────────────
// API Functions
// ─────────────────────────────────────────────────────────────

export const authApi = {
  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthResponse>>(
      '/auth/register',
      payload,
    );
    return data.data;
  },

  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthResponse>>(
      '/auth/login',
      payload,
    );
    return data.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },

  refresh: async (refreshToken: string): Promise<AuthTokens> => {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthTokens>>(
      '/auth/refresh',
      { refreshToken },
    );
    return data.data;
  },

  getMe: async (): Promise<AuthUser> => {
    const { data } = await apiClient.get<ApiSuccessResponse<AuthUser>>('/auth/me');
    return data.data;
  },

  changePassword: async (payload: ChangePasswordPayload): Promise<void> => {
    await apiClient.post('/auth/change-password', payload);
  },

  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const { data } = await apiClient.post<ApiSuccessResponse<{ message: string }>>(
      '/auth/forgot-password',
      { email },
    );
    return data.data;
  },
};
