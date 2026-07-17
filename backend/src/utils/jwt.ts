import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { Role } from '@prisma/client';
import type { StringValue } from 'ms';

// ─────────────────────────────────────────────────────────────
// Token Payload Interfaces
// ─────────────────────────────────────────────────────────────

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  iat: number;
  exp: number;
}

// ─────────────────────────────────────────────────────────────
// Token Generation
// ─────────────────────────────────────────────────────────────

export const signAccessToken = (payload: {
  sub: string;
  email: string;
  role: Role;
}): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as StringValue,
  };
  return jwt.sign(
    { sub: payload.sub, email: payload.email, role: payload.role },
    env.JWT_SECRET,
    options,
  );
};

export const signRefreshToken = (payload: { sub: string; jti: string }): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as StringValue,
  };
  return jwt.sign(
    { sub: payload.sub, jti: payload.jti },
    env.JWT_REFRESH_SECRET,
    options,
  );
};

// ─────────────────────────────────────────────────────────────
// Token Verification
// ─────────────────────────────────────────────────────────────

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  return jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
};
