import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/database.js';
import { sendSuccess } from '../../utils/response.js';
import { AppError } from '../../middleware/errorHandler.js';
import { z } from 'zod';

// Zod validation schema for creating a prescription
export const createPrescriptionSchema = z.object({
  patientId: z.string().uuid(),
  medications: z.array(
    z.object({
      name: z.string().min(1, 'Medication name is required'),
      dosage: z.string().min(1, 'Dosage is required'),
      frequency: z.string().min(1, 'Frequency is required'),
      duration: z.string().min(1, 'Duration is required'),
    })
  ).min(1, 'At least one medication is required'),
  instructions: z.string().optional(),
});

export const getPrescriptionsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const { role, sub: userId } = req.user;

    let prescriptions: any[] = [];

    if (role === 'PATIENT') {
      prescriptions = await prisma.prescription.findMany({
        where: { patientId: userId },
        include: {
          patient: {
            select: {
              email: true,
              profile: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          doctor: {
            include: {
              user: {
                select: {
                  profile: {
                    select: {
                      firstName: true,
                      lastName: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else if (role === 'DOCTOR') {
      // Find the doctor record corresponding to the user ID
      const doctor = await prisma.doctor.findUnique({
        where: { userId },
      });

      if (!doctor) {
        throw new AppError('Doctor profile not found', 404, 'NOT_FOUND');
      }

      prescriptions = await prisma.prescription.findMany({
        where: { doctorId: doctor.id },
        include: {
          patient: {
            select: {
              email: true,
              profile: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          doctor: {
            include: {
              user: {
                select: {
                  profile: {
                    select: {
                      firstName: true,
                      lastName: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else if (role === 'ADMIN') {
      // Admins get everything
      prescriptions = await prisma.prescription.findMany({
        include: {
          patient: {
            select: {
              email: true,
              profile: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          doctor: {
            include: {
              user: {
                select: {
                  profile: {
                    select: {
                      firstName: true,
                      lastName: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    sendSuccess(res, prescriptions, 'Prescriptions retrieved successfully');
  } catch (err) {
    next(err);
  }
};

export const createPrescriptionController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const { role, sub: userId } = req.user;

    if (role !== 'DOCTOR') {
      throw new AppError('Only doctors can issue prescriptions', 403, 'FORBIDDEN');
    }

    const doctor = await prisma.doctor.findUnique({
      where: { userId },
    });

    if (!doctor) {
      throw new AppError('Doctor profile not found', 404, 'NOT_FOUND');
    }

    const parsed = createPrescriptionSchema.parse(req.body);

    // Verify patient user exists
    const patientUser = await prisma.user.findUnique({
      where: { id: parsed.patientId },
    });

    if (!patientUser) {
      throw new AppError('Patient not found', 404, 'NOT_FOUND');
    }

    const prescription = await prisma.prescription.create({
      data: {
        patientId: parsed.patientId,
        doctorId: doctor.id,
        medications: parsed.medications,
        instructions: parsed.instructions || null,
      },
      include: {
        patient: {
          select: {
            email: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        doctor: {
          include: {
            user: {
              select: {
                profile: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    sendSuccess(res, prescription, 'Prescription created successfully');
  } catch (err) {
    next(err);
  }
};
