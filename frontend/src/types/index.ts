// ─────────────────────────────────────────────────────────────
// Shared Frontend Types
// Mirror the backend's response envelopes and common shapes.
// Feature-specific types live in their own module directories.
// ─────────────────────────────────────────────────────────────

// ── API Response Envelopes ────────────────────────────────────

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  code: string;
  message: string;
  errors?: Record<string, string[]>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiPaginatedResponse<T> extends ApiSuccessResponse<T[]> {
  pagination: PaginationMeta;
}

// ── Route Params ──────────────────────────────────────────────

export interface WithId {
  id: string;
}
