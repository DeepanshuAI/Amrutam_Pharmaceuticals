# Architecture Guide (ARCHITECTURE.md)

This document details the architectural design, patterns, workflows, and operations of the Amrutam Telemedicine Platform.

---

## 1. High-Level Architecture

Amrutam is designed as a modular, decoupled web application:

```mermaid
graph TD
    Client[React 19 Client / SPA]
    API[Express.js App / Node.js]
    Postgres[(PostgreSQL DB / Prisma)]
    Redis[(Redis Cache & BullMQ)]

    Client -->|HTTPS / JSON| API
    API -->|ORM queries| Postgres
    API -->|Caching / Task Queues| Redis
```

---

## 2. Layered Architecture (Backend)

The backend follows clean, layered architecture boundaries:

1. **Router Layer** (`*.router.ts`): Binds endpoints, extracts authorization tokens, and runs validation middlewares.
2. **Controller Layer** (`*.controller.ts`): Parses query and body payloads, coordinates request orchestration, and maps results to HTTP responses.
3. **Service Layer** (`*.service.ts`): Encapsulates core business workflows (e.g. transaction logic, notification triggering, timer dispatch).
4. **Repository Layer** (`*.repository.ts`): Interacts directly with database models using Prisma Client (contains row-locks and raw transactional queries).

---

## 3. Core Workflows & Lifecycles

### A. Authentication & Session Flow
```mermaid
sequenceDiagram
    participant User as React Client
    participant Auth as Auth Router/Service
    participant DB as PostgreSQL DB

    User->>Auth: POST /auth/login (email, password)
    Auth->>DB: Fetch user by email
    DB-->>Auth: User record (passwordHash)
    Auth->>Auth: Verify password (bcrypt)
    Auth->>DB: Store SHA256(RefreshToken)
    Auth-->>User: Access Token (JWT, 15m) + Refresh Token (JWT, 7d)
    
    Note over User, Auth: On expiry: POST /auth/refresh with Refresh Token
    Auth->>DB: Lookup SHA256(RefreshToken) and rotate
    Auth-->>User: New Access Token + New Refresh Token
```

### B. Booking Engine Lifecycle
An appointment moves through strict states:

```
AVAILABLE (AvailabilitySlot)
    │
    ▼ [POST /bookings] (Reserve)
RESERVED  ──(Timeout: 10m release queue worker)──► CANCELLED (releases slot)
    │
    ▼ [POST /bookings/:id/payment]
PAYMENT_PENDING
    │
    ▼ [POST /bookings/:id/confirm]
CONFIRMED
    │
    ▼ [PATCH /doctor/appointments/:id/start]
CONSULTATION_STARTED
    │
    ▼ [PATCH /doctor/appointments/:id/complete]
COMPLETED
```

---

## 4. Concurrency, Transactions & Idempotency

### Concurrency Handling
To prevent two patients from double-booking the same availability slot:
- The reservation service wraps queries inside `prisma.$transaction`.
- Inside the transaction, it locks the target slot using raw SQL:
  ```sql
  SELECT id, status, "doctorId" FROM "AvailabilitySlot" WHERE id = $1 FOR UPDATE NOWAIT
  ```
- If a concurrent request has locked the slot, PostgreSQL immediately raises a lock conflict error (`55P03`). The backend catches this, retries up to 3 times with exponential back-off, and ultimately returns a `409 Conflict` (Slot is currently being booked by another user) if the lock cannot be acquired.

### Idempotency Control
Patients clicking "Book" multiple times under flaky network conditions could result in double billing or duplicate slots:
- Requests to `POST /api/v1/bookings` require an `Idempotency-Key` header.
- The `idempotencyMiddleware` creates a SHA256 hash of the header key + user ID.
- It checks the `IdempotencyRecord` table:
  - If a record is found and completed, it returns the cached response status/payload directly.
  - If it is currently in-flight, it returns `409 Conflict` with a `Retry-After` header.
  - If not found, it runs the query, caches the successful outcome, and proceeds.

---

## 5. Scaling & Redis Strategy

### Caching Strategy
- **Search Queries**: Read-heavy doctor directories are cached under the `doctors:search:*` namespace for 5 minutes.
- **Cache Invalidation**: Any profile updates (`PUT /doctors/profile`) or slot generations (`POST /doctors/availability`) invalidate the query cache.
- **Development Fallback**: In-memory LRU cache stores keys locally if Redis is disconnected.

### Scaling Strategy
- **Stateless Application Servers**: Express API nodes do not store session states, enabling horizontal scale-out behind a Load Balancer.
- **Worker Isolation**: BullMQ workers for reservation timeout processing can run on dedicated worker instances, separating task-heavy processing from user-facing API routes.
- **Database Scaling**: Read replicas can offload search queries from the primary transactional instance.
