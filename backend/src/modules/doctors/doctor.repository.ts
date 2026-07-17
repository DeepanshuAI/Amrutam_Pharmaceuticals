import { prisma } from '../../config/database.js';
import type { Prisma, SlotStatus, Doctor } from '@prisma/client';

// ─────────────────────────────────────────────────────────────
// Doctor Repository — Data Access Layer
// ─────────────────────────────────────────────────────────────

const doctorInclude = {
  user: {
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      profile: {
        select: {
          firstName: true,
          lastName: true,
          phoneNumber: true,
          profileImage: true,
        },
      },
    },
  },
} as const satisfies Prisma.DoctorInclude;

// ── Profile Operations ────────────────────────────────────────

export const findDoctorByUserId = async (userId: string) => {
  return prisma.doctor.findUnique({
    where: { userId },
    include: doctorInclude,
  });
};

export const findDoctorById = async (id: string) => {
  return prisma.doctor.findUnique({
    where: { id },
    include: {
      ...doctorInclude,
      availabilitySlots: {
        where: {
          status: 'AVAILABLE',
          startTime: { gte: new Date() },
        },
        orderBy: { startTime: 'asc' },
      },
    },
  });
};

export const upsertDoctorProfile = async (
  userId: string,
  data: {
    specialization: string;
    qualifications: string;
    yearsOfExperience: number;
    consultationFee: number;
    biography?: string | null | undefined;
    clinicName?: string | null | undefined;
    consultationMode?: string | undefined;
    languages?: string[] | undefined;
  },
): Promise<Doctor> => {
  return prisma.doctor.upsert({
    where: { userId },
    create: {
      userId,
      specialization: data.specialization,
      qualifications: data.qualifications,
      yearsOfExperience: data.yearsOfExperience,
      consultationFee: data.consultationFee,
      biography: data.biography ?? null,
      clinicName: data.clinicName ?? null,
      consultationMode: data.consultationMode ?? 'VIDEO',
      languages: data.languages ?? ['English'],
    },
    update: {
      specialization: data.specialization,
      qualifications: data.qualifications,
      yearsOfExperience: data.yearsOfExperience,
      consultationFee: data.consultationFee,
      biography: data.biography ?? null,
      clinicName: data.clinicName ?? null,
      consultationMode: data.consultationMode ?? 'VIDEO',
      languages: data.languages ?? ['English'],
    },
  });
};

// ── Availability Slot Operations ──────────────────────────────

export const findSlotById = async (id: string) => {
  return prisma.availabilitySlot.findUnique({
    where: { id },
    include: { doctor: { select: { id: true, userId: true } } },
  });
};

/**
 * Find conflicting slot that overlaps with the range [startTime, endTime] for a specific doctor.
 * Overlap check: existingStartTime < newEndTime AND existingEndTime > newStartTime
 */
export const findConflictingSlot = async (
  doctorId: string,
  startTime: Date,
  endTime: Date,
  excludeSlotId?: string,
) => {
  return prisma.availabilitySlot.findFirst({
    where: {
      doctorId,
      startTime: { lt: endTime },
      endTime: { gt: startTime },
      ...(excludeSlotId !== undefined && { id: { not: excludeSlotId } }),
    },
  });
};

export const createAvailabilitySlot = async (data: {
  doctorId: string;
  startTime: Date;
  endTime: Date;
  status: SlotStatus;
}) => {
  return prisma.availabilitySlot.create({
    data,
  });
};

export const createAvailabilitySlotsBatch = async (
  slots: Array<{ doctorId: string; startTime: Date; endTime: Date; status: SlotStatus }>,
) => {
  return prisma.$transaction(
    slots.map((slot) =>
      prisma.availabilitySlot.create({
        data: slot,
      })
    )
  );
};

export const findAvailabilitySlots = async (
  doctorId: string,
  filters: { startAfter?: Date | undefined; endBefore?: Date | undefined; status?: SlotStatus | undefined } = {},
) => {
  return prisma.availabilitySlot.findMany({
    where: {
      doctorId,
      ...(filters.startAfter !== undefined && { startTime: { gte: filters.startAfter } }),
      ...(filters.endBefore !== undefined && { endTime: { lte: filters.endBefore } }),
      ...(filters.status !== undefined && { status: filters.status }),
    },
    orderBy: { startTime: 'asc' },
  });
};

export const updateAvailabilitySlot = async (
  id: string,
  data: { startTime?: Date | undefined; endTime?: Date | undefined; status?: SlotStatus | undefined },
) => {
  return prisma.availabilitySlot.update({
    where: { id },
    data: {
      ...(data.startTime !== undefined && { startTime: data.startTime }),
      ...(data.endTime !== undefined && { endTime: data.endTime }),
      ...(data.status !== undefined && { status: data.status }),
    },
  });
};

export const deleteAvailabilitySlot = async (id: string) => {
  return prisma.availabilitySlot.delete({
    where: { id },
  });
};

// ── Search & Filter Listings (Optimized Prisma query) ────────

export const queryDoctorsList = async (params: {
  skip: number;
  take: number;
  where: Prisma.DoctorWhereInput;
  orderBy: Prisma.DoctorOrderByWithRelationInput;
}) => {
  const [items, total] = await prisma.$transaction([
    prisma.doctor.findMany({
      where: params.where,
      include: doctorInclude,
      orderBy: params.orderBy,
      skip: params.skip,
      take: params.take,
    }),
    prisma.doctor.count({
      where: params.where,
    }),
  ]);

  return { items, total };
};

// ── Admin Verification ────────────────────────────────────────

export const verifyDoctor = async (id: string, verified: boolean) => {
  return prisma.doctor.update({
    where: { id },
    data: { verified },
    include: doctorInclude,
  });
};
