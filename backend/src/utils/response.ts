import type { Response } from 'express';
import type { SuccessResponse, PaginatedResponse } from '../types/index.js';

// ─────────────────────────────────────────────────────────────
// Response Helpers
// Utility functions for sending consistent JSON responses
// from any controller.
// ─────────────────────────────────────────────────────────────

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200,
): void => {
  const body: SuccessResponse<T> = {
    success: true,
    data,
    ...(message !== undefined && { message }),
  };
  res.status(statusCode).json(body);
};

export const sendCreated = <T>(res: Response, data: T, message?: string): void => {
  sendSuccess(res, data, message, 201);
};

export const sendPaginated = <T>(
  res: Response,
  data: T[],
  pagination: PaginatedResponse<T>['pagination'],
): void => {
  const body: PaginatedResponse<T> = {
    success: true,
    data,
    pagination,
  };
  res.status(200).json(body);
};
