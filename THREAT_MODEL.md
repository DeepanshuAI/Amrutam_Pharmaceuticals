# Threat Model (THREAT_MODEL.md)

This document contains a structured Threat Model for the Amrutam Telemedicine Platform, defining system assets, trust boundaries, threat scenarios, and mitigations.

---

## 1. System Assets

| Asset ID | Asset Name | Description | Sensitivity |
|---|---|---|---|
| **A-01** | User Credentials | Passwords (plain-text during transmission, hashed at rest), MFA tokens. | Critical |
| **A-02** | JWT Token Secrets | `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` used to sign tokens. | Critical |
| **A-03** | Patient Records | Personal profile details, medical notes, appointments history. | High |
| **A-04** | Doctor Availability | Availability slots, fee details, ratings, reviews. | Medium |
| **A-05** | Transaction Logs | Audit logs, idempotency records, billing data. | High |

---

## 2. Trust Boundaries & Attack Surface

### Trust Boundaries
1. **User Browser ↔ Web Application Server (API Gateway)**: External, untrusted interface. Must enforce SSL/TLS, CORS, rate limits, and authentication.
2. **API Server ↔ PostgreSQL Database**: Internal, trusted boundary. Access restricted by private VPC routing and password authentication.
3. **API Server ↔ Redis Caching/BullMQ Service**: Internal, trusted boundary. Used for rate limit counters, idempotency logs, and background timers.

### Attack Surface
- **Authentication Endpoints**: Register, Login, Refresh, Password Reset. High target for brute-force/credentials stuffing.
- **Booking Engine Endpoints**: Reservation, Payment, Confirmation. Primary target for race conditions (double-booking) and transaction tampering.
- **Doctor Verification Endpoint**: Admin-only. Critical target for privilege escalation attacks.

---

## 3. STRIDE Threat Analysis & Mitigations

### Spoofing (S)
- **Threat**: Attackers hijack active patient/doctor sessions or forge JWT tokens.
- **Mitigation**: Access tokens are signed using SHA-256 algorithm with strong keys, expire in 15 minutes, and refresh tokens rotate on every single exchange. Refresh tokens are stored in the database as SHA-256 hashes (`refreshTokenHash`) to prevent database dump exposure.

### Tampering (T)
- **Threat**: Attackers alter booking status payload or doctor verification flags in transit.
- **Mitigation**: All APIs validate input using strict `zod` schemas. Data queries are fully parameterized via Prisma ORM.

### Repudiation (R)
- **Threat**: Users deny booking an appointment, or an admin denies verifying a fraudulent doctor profile.
- **Mitigation**: Standardized `AuditLog` model tracks key operational events (`USER_REGISTERED`, `BOOKING_CONFIRMED`, `DOCTOR_VERIFIED`, etc.) with timestamps, userId, action details, and IP mapping.

### Information Disclosure (I)
- **Threat**: Patient medical details or database secrets exposed via verbose error stack traces.
- **Mitigation**: Global error handler detects environment (`NODE_ENV === 'production'`). If in production, stack traces are stripped, and generic messages (`An unexpected error occurred`) are returned for 500 errors.

### Denial of Service (D)
- **Threat**: Attackers flood the booking engine or auth registration with requests to exhaust database resources or lock slots.
- **Mitigation**: Implemented `express-rate-limit` globally (100 req/min) and auth-specific limiters (10 req/15 min). PostgreSQL `SELECT ... FOR UPDATE NOWAIT` immediately rejects requests for locked slots instead of holding connection pools waiting.

### Elevation of Privilege (E)
- **Threat**: A patient updates their role to `ADMIN` or verifies a doctor profile.
- **Mitigation**: RBAC validation middleware `authorize('ADMIN')` enforces role policies at the router level. Role updating via user-facing profile endpoints is blocked.

---

## 4. Residual Risks

1. **Local Memory Caching Fallback**: If Redis crashes, the backend falls back to in-memory caching. This works for single-server setups, but in multi-instance horizontal scaling, rate limits and idempotency keys will not sync across servers, leading to potential race conditions on multi-node setups.
   * *Risk level*: Low for local dev/staging; High for production (Production must mandate Redis availability).
2. **Third-party Notification Failures**: E-mails and SMS stubs are printed in logs. Integrating an SMTP or Twilio carrier introduces third-party dependency failures.
   * *Risk level*: Low (Mitigated by worker retry logic in queue service).
