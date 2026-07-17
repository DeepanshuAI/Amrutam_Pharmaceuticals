import type { Request, Response, NextFunction } from 'express';
import * as doctorService from './doctor.service.js';
import {
  updateDoctorProfileSchema,
  createSlotSchema,
  updateSlotSchema,
  weeklyAvailabilitySchema,
  doctorSearchSchema,
} from './doctor.validator.js';
import { sendSuccess } from '../../utils/response.js';
import { AppError } from '../../middleware/errorHandler.js';

// ─────────────────────────────────────────────────────────────
// Request Meta Extraction
// ─────────────────────────────────────────────────────────────

const extractMeta = (req: Request) => ({
  ipAddress: (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? req.socket.remoteAddress,
  userAgent: req.headers['user-agent'],
});

// ── Profile Controllers ───────────────────────────────────────

export const getDoctorDetailsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const doctor = await doctorService.getDoctorById(req.params['id'] as string);
    sendSuccess(res, doctor, 'Doctor profile retrieved successfully');
  } catch (err) {
    next(err);
  }
};

export const updateProfileController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const dto = updateDoctorProfileSchema.parse(req.body);
    const doctor = await doctorService.updateDoctorProfile(
      req.user.sub,
      dto,
      extractMeta(req),
    );
    sendSuccess(res, doctor, 'Doctor profile updated successfully');
  } catch (err) {
    next(err);
  }
};

// ── Search & Listings ─────────────────────────────────────────

export const searchDoctorsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const query = doctorSearchSchema.parse(req.query);
    const result = await doctorService.searchDoctors(query);
    sendSuccess(res, result, 'Doctor directory query successful');
  } catch (err) {
    next(err);
  }
};

// ── Availability Controllers ──────────────────────────────────

export const getAvailabilityController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    
    // Find doctor profile to get doctorId
    const doctor = await doctorService.getDoctorProfileByUserId(req.user.sub);

    const startAfter = req.query['startAfter'] as string | undefined;
    const endBefore = req.query['endBefore'] as string | undefined;
    const status = req.query['status'] as any;

    const slots = await doctorService.getDoctorAvailability(doctor.id, {
      startAfter,
      endBefore,
      status,
    });

    sendSuccess(res, slots, 'Availability slots retrieved successfully');
  } catch (err) {
    next(err);
  }
};

export const createAvailabilityController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const doctor = await doctorService.getDoctorProfileByUserId(req.user.sub);

    // If dayOfWeek is supplied, validate as weekly availability template
    if (req.body && req.body.dayOfWeek) {
      const dto = weeklyAvailabilitySchema.parse(req.body);
      const result = await doctorService.createWeeklyAvailability(doctor.id, dto);
      sendSuccess(res, result, result.message, 201);
      return;
    }

    // Standard single slot creation
    const dto = createSlotSchema.parse(req.body);
    const slot = await doctorService.createSlot(doctor.id, dto);
    sendSuccess(res, slot, 'Availability slot created successfully', 201);
  } catch (err) {
    next(err);
  }
};

export const updateAvailabilityController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const doctor = await doctorService.getDoctorProfileByUserId(req.user.sub);
    const dto = updateSlotSchema.parse(req.body);

    const slot = await doctorService.updateSlot(doctor.id, req.params['id'] as string, dto);
    sendSuccess(res, slot, 'Availability slot updated successfully');
  } catch (err) {
    next(err);
  }
};

export const deleteAvailabilityController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const doctor = await doctorService.getDoctorProfileByUserId(req.user.sub);
    await doctorService.deleteSlot(doctor.id, req.params['id'] as string);

    sendSuccess(res, null, 'Availability slot deleted successfully');
  } catch (err) {
    next(err);
  }
};

// ── Admin Controllers ─────────────────────────────────────────

export const verifyDoctorController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const verified = req.body.verified === true;
    const doctor = await doctorService.verifyDoctorProfile(
      req.params['id'] as string,
      verified,
      req.user.sub,
      extractMeta(req),
    );

    sendSuccess(
      res,
      doctor,
      `Doctor profile verified status updated to ${verified} successfully`,
    );
  } catch (err) {
    next(err);
  }
};
