// ─────────────────────────────────────────────────────────────
// Shared Types
// Domain-agnostic TypeScript types and interfaces used across
// the entire backend application.
// Feature-specific types should live in their own module's
// types directory, not here.
// ─────────────────────────────────────────────────────────────

// ── Generic API Response Shapes ──────────────────────────────

export interface SuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> extends SuccessResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// ── Pagination Query ─────────────────────────────────────────

export interface PaginationQuery {
  page: number;
  limit: number;
}

// ── Request Augmentations ────────────────────────────────────
// Extend Express Request in feature modules where needed.
// e.g. declare module 'express-serve-static-core' { ... }
