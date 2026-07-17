import { z } from 'zod';

// ─────────────────────────────────────────────────────────────
// Zod Schemas for Doctor Module
// ─────────────────────────────────────────────────────────────

export const updateDoctorProfileSchema = z.object({
  specialization: z.string().min(1, 'Specialization is required').max(100).trim(),
  qualifications: z.string().min(1, 'Qualifications are required').max(200).trim(),
  yearsOfExperience: z.number().int().min(0, 'Experience must be a positive integer'),
  consultationFee: z.number().min(0, 'Consultation fee must be positive'),
  biography: z.string().max(1000).trim().optional(),
  clinicName: z.string().max(100).trim().optional(),
  consultationMode: z.enum(['VIDEO', 'IN_PERSON', 'CHAT']).default('VIDEO'),
  languages: z.array(z.string().min(1)).min(1, 'At least one language must be specified').default(['English']),
});

export const createSlotSchema = z.object({
  startTime: z.string().datetime({ message: 'Invalid ISO start time string' }),
  endTime: z.string().datetime({ message: 'Invalid ISO end time string' }),
  status: z.enum(['AVAILABLE', 'RESERVED', 'BOOKED', 'BLOCKED']).default('AVAILABLE'),
}).refine((data) => new Date(data.startTime) < new Date(data.endTime), {
  message: 'Start time must be before end time',
  path: ['endTime'],
});

export const updateSlotSchema = z.object({
  startTime: z.string().datetime({ message: 'Invalid ISO start time string' }).optional(),
  endTime: z.string().datetime({ message: 'Invalid ISO end time string' }).optional(),
  status: z.enum(['AVAILABLE', 'RESERVED', 'BOOKED', 'BLOCKED']).optional(),
}).refine((data) => {
  if (data.startTime && data.endTime) {
    return new Date(data.startTime) < new Date(data.endTime);
  }
  return true;
}, {
  message: 'Start time must be before end time',
  path: ['endTime'],
});

export const weeklyAvailabilitySchema = z.object({
  dayOfWeek: z.enum([
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
  ]),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time format (HH:MM)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time format (HH:MM)'),
  slotDurationMinutes: z.number().int().min(15).max(120),
}).refine((data) => {
  const startParts = data.startTime.split(':').map(Number);
  const endParts = data.endTime.split(':').map(Number);
  const startHour = startParts[0]!;
  const startMin = startParts[1]!;
  const endHour = endParts[0]!;
  const endMin = endParts[1]!;
  return startHour * 60 + startMin < endHour * 60 + endMin;
}, {
  message: 'Start time must be before end time',
  path: ['endTime'],
});

export const doctorSearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  name: z.string().optional(),
  specialization: z.string().optional(),
  experienceMin: z.coerce.number().int().min(0).optional(),
  feeMax: z.coerce.number().min(0).optional(),
  language: z.string().optional(),
  mode: z.string().optional(),
  todayOnly: z.coerce.boolean().optional(),
  ratingMin: z.coerce.number().min(0).max(5).optional(),
  sortBy: z.enum(['experience', 'fee', 'rating', 'reviews']).default('rating'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
