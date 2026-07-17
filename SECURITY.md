# Security Policy & Checklist (SECURITY.md)

This document details the security design, policies, and practices implemented in the Amrutam Telemedicine Platform.

---

## 1. Security Checklist (OWASP Top 10 Alignment)

### A. Authentication & Session Management
- [x] **Secure Password Hashing**: Passwords hashed using `bcrypt` (work factor 10) on registration and change password. Plaintext passwords are never stored or logged.
- [x] **JWT Access & Refresh Tokens**: Implementation of short-lived Access Tokens (15m expiry) and longer-lived Refresh Tokens (7d expiry) to minimize exposure windows.
- [x] **Refresh Token Rotation**: Refresh tokens are one-time use; upon request, the old token is invalidated (revoked/rotated) and a new refresh token pair is issued.
- [x] **Database Hash for Refresh Tokens**: Refresh tokens are stored in the database only as SHA256 hashes (`refreshTokenHash`) to prevent database leaks from exposing active sessions.
- [x] **MFA Readiness**: Database schema contains `mfaEnabled` boolean flags ready for authenticator app TOTP bindings.
- [x] **Account Lockout Policy**: Tracks `failedLoginAttempts` and locks accounts (`lockedUntil`) after 5 consecutive failures.

### B. Authorization (RBAC)
- [x] **Role-Based Access Control**: Strict role validation (`PATIENT`, `DOCTOR`, `ADMIN`) via backend middleware (`authorize('ROLE')`).
- [x] **Resource Ownership Checks**: Endpoints verify user IDs before allowing modifications (e.g., patient can only cancel their own appointments; doctor can only start/complete their own appointments).
- [x] **Secure Route Guards**: React frontend uses protected routing wrappers that check auth states and roles before rendering dashboard views.

### C. Injection & Data Security
- [x] **SQL Injection Prevention**: All database queries are parameterized and executed via Prisma ORM. Raw queries (`$queryRaw`, `$executeRaw`) use tagged template literals which are sanitized and parameterized automatically.
- [x] **Input Validation**: Strict schema enforcement using `zod` validation middleware on both frontend and backend for all incoming request payloads.
- [x] **XSS Protection**: React automatically escapes text content variables during JSX rendering. Security headers (`Helmet`) configure Content Security Policy (CSP) options.
- [x] **Strict HTTP Security Headers**: Backend mounts `helmet()` globally to load default headers (HSTS, CSP, X-Frame-Options: SAMEORIGIN, X-Content-Type-Options: nosniff, Referrer-Policy).
- [x] **CORS Constraints**: Restricts access to domains listed in the `CORS_ORIGIN` environment variable.

### D. Rate Limiting & Denial of Service
- [x] **Global Rate Limiting**: Global limit set to 100 requests per minute per IP.
- [x] **Auth Rate Limiting**: Strict limit of 10 requests per 15 minutes per IP on `/auth/register`, `/auth/login`, and `/auth/refresh` endpoints.
- [x] **Password Reset Limiting**: Strict limit of 3 attempts per hour per IP on `/auth/forgot-password` and `/auth/reset-password`.

---

## 2. Secrets Management & Environment Variables

All secrets are externalized in environment configurations. Do not check `.env` into git. Use the template below:

| Variable | Scope | Purpose | Production Requirement |
|---|---|---|---|
| `DATABASE_URL` | DB Connection | PostgreSQL Connection URI | Dedicated credentials, SSL enabled |
| `JWT_ACCESS_SECRET` | Auth signing | Secret key for access token JWTs | Min 256-bit cryptographically random string |
| `JWT_REFRESH_SECRET` | Auth signing | Secret key for refresh token JWTs | Min 256-bit cryptographically random string |
| `REDIS_URL` | Cache/Queues | Redis Connection URI (e.g. redis://) | TLS enabled connection |

---

## 3. Reporting Vulnerabilities

If you discover a security vulnerability in this project, please report it to the security team at `security@amrutam.com`. Please do not report vulnerabilities through public GitHub issues.
