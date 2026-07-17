import type { SlotStatus } from '@prisma/client';

export interface UpdateDoctorProfileDto {
  specialization: string;
  qualifications: string;
  yearsOfExperience: number;
  consultationFee: number;
  biography?: string | undefined;
  clinicName?: string | undefined;
  consultationMode?: 'VIDEO' | 'IN_PERSON' | 'CHAT' | undefined;
  languages?: string[] | undefined;
}

export interface CreateSlotDto {
  startTime: string; // ISO DateTime
  endTime: string;   // ISO DateTime
  status?: SlotStatus | undefined;
}

export interface UpdateSlotDto {
  startTime?: string | undefined;
  endTime?: string | undefined;
  status?: SlotStatus | undefined;
}

export interface WeeklyAvailabilityDto {
  dayOfWeek: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
  startTime: string; // "HH:MM" e.g. "09:00"
  endTime: string;   // "HH:MM" e.g. "17:00"
  slotDurationMinutes: number; // e.g. 30
}

export interface DoctorSearchQuery {
  page?: number | undefined;
  limit?: number | undefined;
  name?: string | undefined;
  specialization?: string | undefined;
  experienceMin?: number | undefined;
  feeMax?: number | undefined;
  language?: string | undefined;
  mode?: string | undefined;
  todayOnly?: boolean | undefined;
  ratingMin?: number | undefined;
  sortBy?: 'experience' | 'fee' | 'rating' | 'reviews' | undefined;
  sortOrder?: 'asc' | 'desc' | undefined;
}
