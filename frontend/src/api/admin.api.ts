import { apiClient } from './client.js';
import type { ApiSuccessResponse } from '../types/index.js';

export interface AdminUser {
  id: string;
  email: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  createdAt: string;
  profile: {
    id: string;
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
  } | null;
}

export interface AdminAuditLog {
  id: string;
  userId: string | null;
  action: string;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: any;
  createdAt: string;
  user: {
    email: string;
    role: string;
  } | null;
}

export const adminApi = {
  getUsers: async (): Promise<AdminUser[]> => {
    const { data } = await apiClient.get<ApiSuccessResponse<AdminUser[]>>('/admin/users');
    return data.data;
  },

  getAuditLogs: async (): Promise<AdminAuditLog[]> => {
    const { data } = await apiClient.get<ApiSuccessResponse<AdminAuditLog[]>>('/admin/audit-logs');
    return data.data;
  },
};
