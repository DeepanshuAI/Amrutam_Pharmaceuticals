import bcrypt from 'bcrypt';

// ─────────────────────────────────────────────────────────────
// Password Hashing (bcrypt)
// Cost factor 12 is recommended for production:
//   - Fast enough for normal use (~250ms on modern hardware)
//   - Slow enough to make brute-force attacks impractical
// ─────────────────────────────────────────────────────────────

const BCRYPT_ROUNDS = 12;

export const hashPassword = async (plaintext: string): Promise<string> => {
  return bcrypt.hash(plaintext, BCRYPT_ROUNDS);
};

export const verifyPassword = async (
  plaintext: string,
  hash: string,
): Promise<boolean> => {
  return bcrypt.compare(plaintext, hash);
};
