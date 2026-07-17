import type { AppointmentStatus } from '@prisma/client';

// ── Request DTOs ─────────────────────────────────────────────────

export interface CreateBookingDto {
  slotId: string;
  notes?: string;
}

export interface ConfirmBookingDto {
  paymentReference: string;
}

export interface CancelBookingDto {
  reason?: string;
}

export interface RescheduleBookingDto {
  newSlotId: string;
  notes?: string;
}

export interface AdminAppointmentFilters {
  status?: AppointmentStatus;
  doctorId?: string;
  patientId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

// ── Response DTOs ────────────────────────────────────────────────

export interface AppointmentDto {
  id: string;
  patientId: string;
  doctorId: string;
  slotId: string;
  status: AppointmentStatus;
  notes: string | null;
  cancellationReason: string | null;
  paymentReference: string | null;
  reservedAt: Date;
  confirmedAt: Date | null;
  startedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  scheduledStart: Date;
  scheduledEnd: Date;
  createdAt: Date;
  updatedAt: Date;
  patient?: {
    id: string;
    email: string;
    profile: { firstName: string; lastName: string; phoneNumber: string | null } | null;
  };
  doctor?: {
    id: string;
    specialization: string;
    consultationFee: number;
    userId: string;
  };
}

export interface AnalyticsDto {
  bookingsToday: number;
  bookingsThisWeek: number;
  bookingsThisMonth: number;
  cancellationRate: number;
  activeDoctors: number;
  activePatients: number;
  statusDistribution: Record<string, number>;
}
