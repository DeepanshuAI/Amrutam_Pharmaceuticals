import { apiClient } from './client.js';
import type { ApiSuccessResponse } from '../types/index.js';
import type { AuthUser } from './auth.api.js';

export interface UpdateProfilePayload {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
  dateOfBirth?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  bio?: string;
}

export const userApi = {
  updateProfile: async (payload: UpdateProfilePayload): Promise<AuthUser> => {
    // Note: The profile endpoints will be fully expanded in Phase 3.
    // This is set up so the User Profile Page is fully wired and functional.
    const { data } = await apiClient.put<ApiSuccessResponse<AuthUser>>('/auth/profile', payload);
    return data.data;
  },
};
