import { apiClient } from './client.js';
import type { ApiSuccessResponse } from '../types/index.js';

export interface PrescriptionMedication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId: string;
  medications: PrescriptionMedication[];
  instructions: string | null;
  createdAt: string;
  updatedAt: string;
  patient: {
    email: string;
    profile: {
      firstName: string;
      lastName: string;
    } | null;
  };
  doctor: {
    specialization: string;
    user: {
      profile: {
        firstName: string;
        lastName: string;
      } | null;
    };
  };
}

export interface CreatePrescriptionPayload {
  patientId: string;
  medications: PrescriptionMedication[];
  instructions?: string;
}

export const prescriptionApi = {
  getPrescriptions: async (): Promise<Prescription[]> => {
    const { data } = await apiClient.get<ApiSuccessResponse<Prescription[]>>('/prescriptions');
    return data.data;
  },

  createPrescription: async (payload: CreatePrescriptionPayload): Promise<Prescription> => {
    const { data } = await apiClient.post<ApiSuccessResponse<Prescription>>('/prescriptions', payload);
    return data.data;
  },
};
