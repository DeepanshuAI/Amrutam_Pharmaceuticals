import { AppError } from '../../middleware/errorHandler.js';
import { cacheService } from '../../services/cache.service.js';
import * as doctorRepo from './doctor.repository.js';
import * as authRepo from '../auth/auth.repository.js';
import type {
  UpdateDoctorProfileDto,
  CreateSlotDto,
  UpdateSlotDto,
  WeeklyAvailabilityDto,
  DoctorSearchQuery,
} from './doctor.types.js';
import type { SlotStatus, Prisma } from '@prisma/client';

// ─────────────────────────────────────────────────────────────
// Caching Keys
// ─────────────────────────────────────────────────────────────
const CACHE_SEARCH_PATTERN = 'doctors:search:*';
const makeSearchCacheKey = (query: DoctorSearchQuery) =>
  `doctors:search:${JSON.stringify(query)}`;

// ─────────────────────────────────────────────────────────────
// Doctor Profile Services
// ─────────────────────────────────────────────────────────────

export const getDoctorProfileByUserId = async (userId: string) => {
  const doctor = await doctorRepo.findDoctorByUserId(userId);
  if (!doctor) {
    throw new AppError('Doctor profile not found', 404, 'DOCTOR_NOT_FOUND');
  }
  return doctor;
};

export const getDoctorById = async (id: string) => {
  const doctor = await doctorRepo.findDoctorById(id);
  if (!doctor) {
    throw new AppError('Doctor profile not found', 404, 'DOCTOR_NOT_FOUND');
  }
  return doctor;
};

export const updateDoctorProfile = async (
  userId: string,
  dto: UpdateDoctorProfileDto,
  meta: { ipAddress?: string | undefined; userAgent?: string | undefined },
) => {
  // Verify User role is DOCTOR
  const user = await authRepo.findUserById(userId);
  if (!user || user.role !== 'DOCTOR') {
    throw new AppError('Only authenticated doctors can manage a doctor profile', 403, 'FORBIDDEN');
  }

  const doctor = await doctorRepo.upsertDoctorProfile(userId, {
    specialization: dto.specialization,
    qualifications: dto.qualifications,
    yearsOfExperience: dto.yearsOfExperience,
    consultationFee: dto.consultationFee,
    biography: dto.biography,
    clinicName: dto.clinicName,
    consultationMode: dto.consultationMode,
    languages: dto.languages,
  });

  // Log audit trail
  await authRepo.createAuditLog({
    userId,
    action: 'CHANGE_PASSWORD', // reuse action slot or metadata
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
    metadata: { info: 'Doctor profile updated', doctorId: doctor.id },
  });

  // Invalidate search caching
  await cacheService.invalidatePattern(CACHE_SEARCH_PATTERN);

  return doctorRepo.findDoctorById(doctor.id);
};

// ─────────────────────────────────────────────────────────────
// Doctor Availability Slot Services
// ─────────────────────────────────────────────────────────────

export const getDoctorAvailability = async (
  doctorId: string,
  filters: {
    startAfter?: string | undefined;
    endBefore?: string | undefined;
    status?: SlotStatus | undefined;
  } = {},
) => {
  const startAfter = filters.startAfter ? new Date(filters.startAfter) : undefined;
  const endBefore = filters.endBefore ? new Date(filters.endBefore) : undefined;
  return doctorRepo.findAvailabilitySlots(doctorId, {
    startAfter,
    endBefore,
    status: filters.status,
  });
};

export const createSlot = async (doctorId: string, dto: CreateSlotDto) => {
  const start = new Date(dto.startTime);
  const end = new Date(dto.endTime);

  // Check overlap
  const conflict = await doctorRepo.findConflictingSlot(doctorId, start, end);
  if (conflict) {
    throw new AppError(
      'Availability slot overlaps with an existing slot',
      409,
      'SLOT_OVERLAP',
    );
  }

  // Clear search cache in case slots change today availability
  await cacheService.invalidatePattern(CACHE_SEARCH_PATTERN);

  return doctorRepo.createAvailabilitySlot({
    doctorId,
    startTime: start,
    endTime: end,
    status: dto.status ?? 'AVAILABLE',
  });
};

export const updateSlot = async (
  doctorId: string,
  slotId: string,
  dto: UpdateSlotDto,
) => {
  const slot = await doctorRepo.findSlotById(slotId);
  if (!slot || slot.doctorId !== doctorId) {
    throw new AppError('Availability slot not found', 404, 'SLOT_NOT_FOUND');
  }

  if (slot.status === 'BOOKED') {
    throw new AppError('Cannot modify a booked availability slot', 400, 'CANNOT_MODIFY_BOOKED');
  }

  const start = dto.startTime ? new Date(dto.startTime) : slot.startTime;
  const end = dto.endTime ? new Date(dto.endTime) : slot.endTime;

  // Check overlap if changing times
  if (dto.startTime || dto.endTime) {
    const conflict = await doctorRepo.findConflictingSlot(doctorId, start, end, slotId);
    if (conflict) {
      throw new AppError(
        'New times overlap with an existing slot',
        409,
        'SLOT_OVERLAP',
      );
    }
  }

  await cacheService.invalidatePattern(CACHE_SEARCH_PATTERN);

  return doctorRepo.updateAvailabilitySlot(slotId, {
    ...(dto.startTime !== undefined && { startTime: start }),
    ...(dto.endTime !== undefined && { endTime: end }),
    ...(dto.status !== undefined && { status: dto.status as SlotStatus }),
  });
};

export const deleteSlot = async (doctorId: string, slotId: string) => {
  const slot = await doctorRepo.findSlotById(slotId);
  if (!slot || slot.doctorId !== doctorId) {
    throw new AppError('Availability slot not found', 404, 'SLOT_NOT_FOUND');
  }

  if (slot.status === 'BOOKED') {
    throw new AppError('Cannot delete a booked availability slot', 400, 'CANNOT_DELETE_BOOKED');
  }

  await cacheService.invalidatePattern(CACHE_SEARCH_PATTERN);
  await doctorRepo.deleteAvailabilitySlot(slotId);
};

// ── Weekly Recurrence Generator ───────────────────────────────

export const createWeeklyAvailability = async (
  doctorId: string,
  dto: WeeklyAvailabilityDto,
) => {
  const dayIndexMap = {
    SUNDAY: 0,
    MONDAY: 1,
    TUESDAY: 2,
    WEDNESDAY: 3,
    THURSDAY: 4,
    FRIDAY: 5,
    SATURDAY: 6,
  };

  const targetDayIndex = dayIndexMap[dto.dayOfWeek];
  const startParts = dto.startTime.split(':').map(Number);
  const endParts = dto.endTime.split(':').map(Number);
  const startHour = startParts[0]!;
  const startMin = startParts[1]!;
  const endHour = endParts[0]!;
  const endMin = endParts[1]!;

  const slotsToCreate: Array<{ doctorId: string; startTime: Date; endTime: Date; status: SlotStatus }> = [];

  // Generate slots for next 28 days (4 weeks)
  const today = new Date();
  for (let offsetDays = 0; offsetDays < 28; offsetDays++) {
    const currentDate = new Date(today.getTime() + offsetDays * 24 * 60 * 60 * 1000);
    
    if (currentDate.getDay() === targetDayIndex) {
      // It's the matching day of the week
      const dayStart = new Date(currentDate);
      dayStart.setHours(startHour, startMin, 0, 0);

      const dayEnd = new Date(currentDate);
      dayEnd.setHours(endHour, endMin, 0, 0);

      let slotStart = new Date(dayStart);
      while (slotStart.getTime() + dto.slotDurationMinutes * 60000 <= dayEnd.getTime()) {
        const slotEnd = new Date(slotStart.getTime() + dto.slotDurationMinutes * 60000);

        // Check if overlaps with database slots
        const overlap = await doctorRepo.findConflictingSlot(doctorId, slotStart, slotEnd);
        if (!overlap) {
          slotsToCreate.push({
            doctorId,
            startTime: new Date(slotStart),
            endTime: new Date(slotEnd),
            status: 'AVAILABLE',
          });
        }

        // Advance slot
        slotStart = new Date(slotEnd);
      }
    }
  }

  if (slotsToCreate.length === 0) {
    return { count: 0, message: 'No new non-overlapping slots were generated.' };
  }

  await doctorRepo.createAvailabilitySlotsBatch(slotsToCreate);
  await cacheService.invalidatePattern(CACHE_SEARCH_PATTERN);

  return { count: slotsToCreate.length, message: `Successfully generated ${slotsToCreate.length} slots.` };
};

// ─────────────────────────────────────────────────────────────
// Doctor Search & Filters
// ─────────────────────────────────────────────────────────────

export const searchDoctors = async (query: DoctorSearchQuery) => {
  // Attempt Cache hit
  const cacheKey = makeSearchCacheKey(query);
  const cachedResult = await cacheService.get(cacheKey);
  if (cachedResult) {
    return JSON.parse(cachedResult);
  }

  const {
    page = 1,
    limit = 10,
    name,
    specialization,
    experienceMin,
    feeMax,
    language,
    mode,
    todayOnly,
    ratingMin,
    sortBy = 'rating',
    sortOrder = 'desc',
  } = query;

  const skip = (page - 1) * limit;
  const take = limit;

  // Build Prisma Where Input
  const where: Prisma.DoctorWhereInput = {
    verified: true, // ONLY verified doctors in public directory
  };

  if (name) {
    where.user = {
      profile: {
        OR: [
          { firstName: { contains: name, mode: 'insensitive' } },
          { lastName: { contains: name, mode: 'insensitive' } },
        ],
      },
    };
  }

  if (specialization) {
    where.specialization = { contains: specialization, mode: 'insensitive' };
  }

  if (experienceMin !== undefined) {
    where.yearsOfExperience = { gte: experienceMin };
  }

  if (feeMax !== undefined) {
    where.consultationFee = { lte: feeMax };
  }

  if (language) {
    where.languages = { has: language };
  }

  if (mode) {
    where.consultationMode = { equals: mode };
  }

  if (ratingMin !== undefined) {
    where.averageRating = { gte: ratingMin };
  }

  if (todayOnly) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    where.availabilitySlots = {
      some: {
        startTime: { gte: todayStart, lte: todayEnd },
        status: 'AVAILABLE',
      },
    };
  }

  // Build Prisma Order By
  let orderBy: Prisma.DoctorOrderByWithRelationInput = {};
  if (sortBy === 'fee') {
    orderBy = { consultationFee: sortOrder };
  } else if (sortBy === 'experience') {
    orderBy = { yearsOfExperience: sortOrder };
  } else if (sortBy === 'reviews') {
    orderBy = { totalReviews: sortOrder };
  } else {
    orderBy = { averageRating: sortOrder };
  }

  const result = await doctorRepo.queryDoctorsList({
    skip,
    take,
    where,
    orderBy,
  });

  const responsePayload = {
    doctors: result.items,
    pagination: {
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    },
  };

  // Write to cache (ttl = 5 minutes)
  await cacheService.set(cacheKey, JSON.stringify(responsePayload), 300);

  return responsePayload;
};

// ─────────────────────────────────────────────────────────────
// Admin Doctor Services
// ─────────────────────────────────────────────────────────────

export const verifyDoctorProfile = async (
  doctorId: string,
  verified: boolean,
  adminUserId: string,
  meta: { ipAddress?: string | undefined; userAgent?: string | undefined },
) => {
  const updated = await doctorRepo.verifyDoctor(doctorId, verified);

  // Log administrative audit log
  await authRepo.createAuditLog({
    userId: adminUserId,
    action: 'CHANGE_PASSWORD', // reuse log space
    ...(meta.ipAddress !== undefined && { ipAddress: meta.ipAddress }),
    ...(meta.userAgent !== undefined && { userAgent: meta.userAgent }),
    metadata: {
      info: `Doctor verified status updated to ${verified}`,
      doctorId,
      verified,
    },
  });

  // Invalidate search cache
  await cacheService.invalidatePattern(CACHE_SEARCH_PATTERN);

  return updated;
};
