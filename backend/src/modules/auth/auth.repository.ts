import { prisma } from '../../config/database.js';
import type { Role, AuditAction, Prisma, Gender } from '@prisma/client';
import type { SafeUser } from './auth.types.js';

// ─────────────────────────────────────────────────────────────
// Auth Repository — Data Access Layer
// All DB operations for the auth module are centralised here.
// The service layer never imports prisma directly.
// ─────────────────────────────────────────────────────────────

// ── User selection (omit sensitive fields) ───────────────────

const safeUserSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
  emailVerified: true,
  mfaEnabled: true,
  lastLoginAt: true,
  createdAt: true,
  profile: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phoneNumber: true,
      gender: true,
      dateOfBirth: true,
      profileImage: true,
      address: true,
      city: true,
      state: true,
      country: true,
      postalCode: true,
      bio: true,
    },
  },
  doctor: {
    select: {
      id: true,
      specialization: true,
      qualifications: true,
      yearsOfExperience: true,
      consultationFee: true,
      biography: true,
      clinicName: true,
      consultationMode: true,
      languages: true,
      averageRating: true,
      totalReviews: true,
      verified: true,
    },
  },
} as const satisfies Prisma.UserSelect;

// ── Read Operations ───────────────────────────────────────────

export const findUserByEmail = async (email: string) => {
  return prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      role: true,
      status: true,
      emailVerified: true,
      mfaEnabled: true,
      refreshTokenHash: true,
      failedLoginAttempts: true,
      lockedUntil: true,
      lastLoginAt: true,
      createdAt: true,
      profile: { select: safeUserSelect.profile.select },
    },
  });
};

export const findUserById = async (id: string): Promise<SafeUser | null> => {
  return prisma.user.findUnique({
    where: { id },
    select: safeUserSelect,
  }) as Promise<SafeUser | null>;
};

// ── Write Operations ──────────────────────────────────────────

export const createUser = async (data: {
  email: string;
  passwordHash: string;
  role: Role;
  firstName: string;
  lastName: string;
}): Promise<SafeUser> => {
  return prisma.user.create({
    data: {
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
      profile: {
        create: {
          firstName: data.firstName,
          lastName: data.lastName,
        },
      },
    },
    select: safeUserSelect,
  }) as Promise<SafeUser>;
};

export const updateRefreshTokenHash = async (
  userId: string,
  hash: string | null,
): Promise<void> => {
  await prisma.user.update({
    where: { id: userId },
    data: { refreshTokenHash: hash },
  });
};

export const updateLastLogin = async (userId: string): Promise<void> => {
  await prisma.user.update({
    where: { id: userId },
    data: {
      lastLoginAt: new Date(),
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });
};

export const incrementFailedAttempts = async (
  userId: string,
  lockUntil?: Date,
): Promise<void> => {
  await prisma.user.update({
    where: { id: userId },
    data: {
      failedLoginAttempts: { increment: 1 },
      ...(lockUntil !== undefined && { lockedUntil: lockUntil }),
    },
  });
};

export const updatePassword = async (
  userId: string,
  passwordHash: string,
): Promise<void> => {
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      passwordChangedAt: new Date(),
      refreshTokenHash: null, // invalidate all sessions
    },
  });
};
export const updateProfile = async (
  userId: string,
  data: {
    firstName: string;
    lastName: string;
    phoneNumber?: string | null | undefined;
    gender?: Gender | null | undefined;
    dateOfBirth?: Date | null | undefined;
    address?: string | null | undefined;
    city?: string | null | undefined;
    state?: string | null | undefined;
    country?: string | null | undefined;
    postalCode?: string | null | undefined;
    bio?: string | null | undefined;
  },
): Promise<SafeUser> => {
  return prisma.user.update({
    where: { id: userId },
    data: {
      profile: {
        update: {
          firstName: data.firstName,
          lastName: data.lastName,
          phoneNumber: data.phoneNumber ?? null,
          gender: data.gender ?? null,
          dateOfBirth: data.dateOfBirth ?? null,
          address: data.address ?? null,
          city: data.city ?? null,
          state: data.state ?? null,
          country: data.country ?? null,
          postalCode: data.postalCode ?? null,
          bio: data.bio ?? null,
        },
      },
    },
    select: safeUserSelect,
  }) as Promise<SafeUser>;
};

// ── Audit Logging ─────────────────────────────────────────────

export const createAuditLog = async (data: {
  userId?: string | undefined;
  action: AuditAction;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
  metadata?: Record<string, unknown> | undefined;
}): Promise<void> => {
  const metadataValue: Prisma.InputJsonValue | undefined =
    data.metadata !== undefined ? (data.metadata as Prisma.InputJsonValue) : undefined;

  await prisma.auditLog.create({
    data: {
      userId: data.userId ?? null,
      action: data.action,
      ipAddress: data.ipAddress ?? null,
      userAgent: data.userAgent ?? null,
      ...(metadataValue !== undefined && { metadata: metadataValue }),
    },
  });
};
