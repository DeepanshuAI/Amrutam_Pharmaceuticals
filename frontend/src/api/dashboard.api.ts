import { apiClient } from './client.js';
import type { ApiSuccessResponse } from '../types/index.js';

export interface DashboardActivity {
  id: string;
  title: string;
  date: string;
  type: 'APPOINTMENT' | 'PRESCRIPTION' | 'SECURITY';
}

export interface PatientDashboardMetrics {
  role: 'PATIENT';
  upcomingAppointments: number;
  completedConsultations: number;
  activePrescriptions: number;
  recentActivity: DashboardActivity[];
}

export interface DoctorDashboardMetrics {
  role: 'DOCTOR';
  todaysAppointments: number;
  totalPatients: number;
  availableSlots: number;
  completedConsultations: number;
  recentActivity: DashboardActivity[];
}

export interface AdminDashboardMetrics {
  role: 'ADMIN';
  totalUsers: number;
  totalDoctors: number;
  totalAppointments: number;
  totalConsultations: number;
  totalPrescriptions: number;
  auditLogCount: number;
  revenue: number;
  recentActivity: DashboardActivity[];
}

export type DashboardMetrics = PatientDashboardMetrics | DoctorDashboardMetrics | AdminDashboardMetrics;

export const dashboardApi = {
  getMetrics: async (): Promise<DashboardMetrics> => {
    const { data } = await apiClient.get<ApiSuccessResponse<DashboardMetrics>>('/dashboard/metrics');
    return data.data;
  },
};
