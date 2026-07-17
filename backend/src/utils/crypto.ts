import { createHash, randomBytes } from 'node:crypto';

// ─────────────────────────────────────────────────────────────
// Cryptographic Utilities
// SHA-256 is used for token hashing (not passwords).
// This is safe because tokens are already high-entropy random
// strings — they don't need bcrypt's key-stretching.
// ─────────────────────────────────────────────────────────────

/**
 * Hash a token using SHA-256.
 * Used to store refresh tokens and password-reset tokens in the DB.
 */
export const hashToken = (token: string): string => {
  return createHash('sha256').update(token).digest('hex');
};

/**
 * Generate a cryptographically secure random hex string.
 * @param bytes Number of random bytes (output length = bytes * 2)
 */
export const generateSecureToken = (bytes = 32): string => {
  return randomBytes(bytes).toString('hex');
};

/**
 * Generate a unique JWT ID (JTI) for refresh token rotation tracking.
 */
export const generateJti = (): string => generateSecureToken(16);
