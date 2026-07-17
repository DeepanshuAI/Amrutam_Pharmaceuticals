import { apiClient } from './client';

// ── Types ─────────────────────────────────────────────────────────

export type AppointmentStatus =
  | 'RESERVED'
  | 'PAYMENT_PENDING'
  | 'CONFIRMED'
  | 'CONSULTATION_STARTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface AppointmentPatient {
  id: string;
  email: string;
  profile: {
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
  } | null;
}

export interface AppointmentDoctor {
  id: string;
  specialization: string;
  consultationFee: number;
  userId: string;
}

export interface AppointmentSlot {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  slotId: string;
  status: AppointmentStatus;
  notes: string | null;
  cancellationReason: string | null;
  paymentReference: string | null;
  reservedAt: string;
  confirmedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  scheduledStart: string;
  scheduledEnd: string;
  createdAt: string;
  updatedAt: string;
  patient?: AppointmentPatient;
  doctor?: AppointmentDoctor;
  slot?: AppointmentSlot;
}

export interface PaginatedAppointments {
  appointments: Appointment[];
  total: number;
  page: number;
  limit: number;
}

export interface DoctorSchedule {
  today: Appointment[];
  upcoming: Appointment[];
  total: number;
}

export interface Analytics {
  bookingsToday: number;
  bookingsThisWeek: number;
  bookingsThisMonth: number;
  cancellationRate: number;
  activeDoctors: number;
  activePatients: number;
  statusDistribution: Record<string, number>;
}

// ── Patient API ───────────────────────────────────────────────────

export const appointmentApi = {
  // Book a slot — requires an Idempotency-Key
  bookSlot: (slotId: string, notes: string | undefined, idempotencyKey: string) =>
    apiClient.post<{ data: Appointment }>(
      '/bookings',
      { slotId, ...(notes ? { notes } : {}) },
      { headers: { 'Idempotency-Key': idempotencyKey } }
    ),

  // Move to PAYMENT_PENDING
  initiatePayment: (appointmentId: string) =>
    apiClient.post<{ data: Appointment }>(`/bookings/${appointmentId}/payment`, {}),

  // Confirm after payment
  confirmBooking: (appointmentId: string, paymentReference: string) =>
    apiClient.post<{ data: Appointment }>(`/bookings/${appointmentId}/confirm`, { paymentReference }),

  // Get my appointments
  getMyAppointments: (page = 1, limit = 20) =>
    apiClient.get<{ data: PaginatedAppointments }>(`/bookings/me?page=${page}&limit=${limit}`),

  // Get specific appointment
  getAppointmentById: (id: string) =>
    apiClient.get<{ data: Appointment }>(`/bookings/${id}`),

  // Cancel
  cancelBooking: (appointmentId: string, reason?: string) =>
    apiClient.delete<{ data: Appointment }>(`/bookings/${appointmentId}`, {
      data: { ...(reason ? { reason } : {}) },
    }),

  // Reschedule
  rescheduleBooking: (appointmentId: string, newSlotId: string, idempotencyKey: string) =>
    apiClient.post<{ data: Appointment }>(
      `/bookings/${appointmentId}/reschedule`,
      { newSlotId },
      { headers: { 'Idempotency-Key': idempotencyKey } }
    ),
};

// ── Doctor API ────────────────────────────────────────────────────

export const doctorAppointmentApi = {
  getSchedule: () =>
    apiClient.get<{ data: DoctorSchedule }>('/doctor/appointments'),

  startConsultation: (appointmentId: string) =>
    apiClient.patch<{ data: Appointment }>(`/doctor/appointments/${appointmentId}/start`, {}),

  completeConsultation: (appointmentId: string) =>
    apiClient.patch<{ data: Appointment }>(`/doctor/appointments/${appointmentId}/complete`, {}),
};

// ── Admin API ─────────────────────────────────────────────────────

export const adminAppointmentApi = {
  getAllAppointments: (params: Record<string, string | number | undefined> = {}) => {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
      .join('&');
    return apiClient.get<{ data: PaginatedAppointments }>(`/admin/appointments${query ? '?' + query : ''}`);
  },

  getAnalytics: () =>
    apiClient.get<{ data: Analytics }>('/admin/appointments/analytics'),
};
