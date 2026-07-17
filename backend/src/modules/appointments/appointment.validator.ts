import { z } from 'zod';
import { AppointmentStatus } from '@prisma/client';

export const createBookingSchema = z.object({
  slotId: z.string().uuid('slotId must be a valid UUID'),
  notes: z.string().max(1000).optional(),
});

export const confirmBookingSchema = z.object({
  paymentReference: z.string().min(1, 'Payment reference is required').max(256),
});

export const cancelBookingSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const rescheduleBookingSchema = z.object({
  newSlotId: z.string().uuid('newSlotId must be a valid UUID'),
  notes: z.string().max(1000).optional(),
});

export const adminFiltersSchema = z.object({
  status: z.nativeEnum(AppointmentStatus).optional(),
  doctorId: z.string().uuid().optional(),
  patientId: z.string().uuid().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ConfirmBookingInput = z.infer<typeof confirmBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type RescheduleBookingInput = z.infer<typeof rescheduleBookingSchema>;
export type AdminFiltersInput = z.infer<typeof adminFiltersSchema>;
