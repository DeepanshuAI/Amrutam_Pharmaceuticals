import { apiClient } from './client.js';
import type { ApiSuccessResponse } from '../types/index.js';

// ─────────────────────────────────────────────────────────────
// Type Definitions
// ─────────────────────────────────────────────────────────────

export interface DoctorProfile {
  id: string;
  userId: string;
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
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    email: string;
    role: string;
    status: string;
    profile: {
      firstName: string;
      lastName: string;
      phoneNumber: string | null;
      profileImage: string | null;
    } | null;
  };
  availabilitySlots?: AvailabilitySlot[];
}

export type SlotStatus = 'AVAILABLE' | 'RESERVED' | 'BOOKED' | 'BLOCKED';

export interface AvailabilitySlot {
  id: string;
  doctorId: string;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  status: SlotStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorSearchQuery {
  page?: number;
  limit?: number;
  name?: string;
  specialization?: string;
  experienceMin?: number;
  feeMax?: number;
  language?: string;
  mode?: string;
  todayOnly?: boolean;
  ratingMin?: number;
  sortBy?: 'experience' | 'fee' | 'rating' | 'reviews';
  sortOrder?: 'asc' | 'desc';
}

export interface DoctorSearchResponse {
  doctors: DoctorProfile[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UpdateDoctorProfilePayload {
  specialization: string;
  qualifications: string;
  yearsOfExperience: number;
  consultationFee: number;
  biography?: string;
  clinicName?: string;
  consultationMode?: 'VIDEO' | 'IN_PERSON' | 'CHAT';
  languages?: string[];
}

export interface CreateSlotPayload {
  startTime: string;
  endTime: string;
  status?: SlotStatus;
}

export interface WeeklyAvailabilityPayload {
  dayOfWeek: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  slotDurationMinutes: number;
}

export interface UpdateSlotPayload {
  startTime?: string;
  endTime?: string;
  status?: SlotStatus;
}

// ─────────────────────────────────────────────────────────────
// Doctor API Operations
// ─────────────────────────────────────────────────────────────

export const doctorApi = {
  // Public directory search
  searchDoctors: async (params?: DoctorSearchQuery): Promise<DoctorSearchResponse> => {
    const { data } = await apiClient.get<ApiSuccessResponse<DoctorSearchResponse>>('/doctors', {
      params,
    });
    return data.data;
  },

  // Get specific doctor details
  getDoctorDetails: async (id: string): Promise<DoctorProfile> => {
    const { data } = await apiClient.get<ApiSuccessResponse<DoctorProfile>>(`/doctors/${id}`);
    return data.data;
  },

  // Update profile (doctor only)
  updateProfile: async (payload: UpdateDoctorProfilePayload): Promise<DoctorProfile> => {
    const { data } = await apiClient.put<ApiSuccessResponse<DoctorProfile>>('/doctors/profile', payload);
    return data.data;
  },

  // Retrieve current doctor slots
  getAvailability: async (params?: {
    startAfter?: string;
    endBefore?: string;
    status?: SlotStatus;
  }): Promise<AvailabilitySlot[]> => {
    const { data } = await apiClient.get<ApiSuccessResponse<AvailabilitySlot[]>>('/doctors/availability', {
      params,
    });
    return data.data;
  },

  // Create slot (single)
  createSlot: async (payload: CreateSlotPayload): Promise<AvailabilitySlot> => {
    const { data } = await apiClient.post<ApiSuccessResponse<AvailabilitySlot>>('/doctors/availability', payload);
    return data.data;
  },

  // Create slots weekly recurring template
  createWeeklyAvailability: async (payload: WeeklyAvailabilityPayload): Promise<{ count: number; message: string }> => {
    const { data } = await apiClient.post<ApiSuccessResponse<{ count: number; message: string }>>('/doctors/availability', payload);
    return data.data;
  },

  // Update slot status / hours
  updateSlot: async (id: string, payload: UpdateSlotPayload): Promise<AvailabilitySlot> => {
    const { data } = await apiClient.patch<ApiSuccessResponse<AvailabilitySlot>>(`/doctors/availability/${id}`, payload);
    return data.data;
  },

  // Delete slot
  deleteSlot: async (id: string): Promise<void> => {
    await apiClient.delete(`/doctors/availability/${id}`);
  },

  // Admin Verification
  verifyDoctor: async (id: string, verified: boolean): Promise<DoctorProfile> => {
    const { data } = await apiClient.patch<ApiSuccessResponse<DoctorProfile>>(`/admin/doctors/${id}/verify`, {
      verified,
    });
    return data.data;
  },
};
