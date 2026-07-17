// ─────────────────────────────────────────────────────────────
// Express Request Augmentation
// Adds the authenticated `user` field to every Express Request
// so controllers can access it in a type-safe way.
// ─────────────────────────────────────────────────────────────

import type { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        sub: string;
        email: string;
        role: Role;
        iat: number;
        exp: number;
      };
    }
  }
}

export {};
