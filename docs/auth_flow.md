# Authentication Flow & Architecture — Phase 2

This document details the design, security controls, and transaction flows of the Amrutam Identity & Authentication system.

---

## 1. Database Model (Prisma)

The user model utilizes a 1-to-1 relationship with profile details, indexing email, role, and status for optimized query times:

```mermaid
classDiagram
  User "1" -- "1" Profile : profile
  User "1" -- "*" AuditLog : auditLogs
  
  class User {
    +String id (UUID)
    +String email (Unique)
    +String passwordHash
    +Role role
    +UserStatus status
    +Boolean emailVerified
    +Boolean mfaEnabled
    +String refreshTokenHash
    +Int failedLoginAttempts
    +DateTime lockedUntil
    +DateTime lastLoginAt
  }

  class Profile {
    +String id (UUID)
    +String userId
    +String firstName
    +String lastName
    +String phoneNumber
    +Gender gender
    +DateTime dateOfBirth
    +String address
  }

  class AuditLog {
    +String id (UUID)
    +String userId
    +AuditAction action
    +String ipAddress
    +String userAgent
    +Json metadata
  }
```

---

## 2. Sequence Diagram: Authentication & Token Rotation

Below is the workflow showing:
1. Registration / Login.
2. Silent Refresh (JWT expiration interceptor) with token rotation.
3. Session revocation on reuse detection.

```mermaid
sequenceDiagram
  autonumber
  actor Client as SPA Frontend (React)
  participant API as Express API Gate
  participant DB as PostgreSQL Database
  
  Note over Client, DB: 1. User Registration & Credentials Lockout Check
  Client->>API: POST /auth/register (Credentials & Profile)
  API->>DB: Check email existence & Create entries
  DB-->>API: User details
  API->>API: Sign Short-lived Access Token & JTI-hashed Refresh Token
  API->>DB: Store SHA-256 hashed Refresh Token
  API-->>Client: Access Token (in-memory) + Refresh Token (localStore)

  Note over Client, DB: 2. Protected Route Access
  Client->>API: GET /auth/me (Authorization: Bearer <AccessToken>)
  API->>API: Verify Access Token signature & iat/exp
  API-->>Client: 200 Success Response (Safe User Envelope)

  Note over Client, DB: 3. Token Expiry & Silent Refresh (Rotation)
  Client->>API: GET /auth/me (Expired Access Token)
  API-->>Client: 401 Unauthorized (code: TOKEN_EXPIRED)
  Client->>API: POST /auth/refresh (Body: { refreshToken })
  API->>DB: Query User refresh token hash
  API->>API: Verify Refresh Token signature & JTI match
  alt Hash Matches
    API->>API: Generate new Access Token + new Refresh Token (JTI rotated)
    API->>DB: Update database with new SHA-256 hash
    API-->>Client: New Access Token + New Refresh Token
    Client->>API: Retry failed GET /auth/me with new Access Token
    API-->>Client: 200 Success Response
  else Hash Mismatch (Token Reuse Detected)
    API->>DB: Set User refreshTokenHash = NULL (Revoke all sessions)
    API-->>Client: 401 Unauthorized (code: TOKEN_REUSE)
    Note over Client: Client clears memory & localStore, redirects to /login
  end
```

---

## 3. Security Hardening Controls

1. **Token Storage**:
   - Access tokens are stored solely in **memory** to prevent XSS exfiltration.
   - Refresh tokens are stored in the client's `localStorage` and sent in POST bodies.
2. **Account Lockout**:
   - `failedLoginAttempts` increments on every invalid attempt.
   - Upon reaching 5 consecutive failures, `lockedUntil` is set to `now + 30 minutes`.
   - Logging in is blocked during this window, and a warning is logged to the Audit Trails.
3. **Rate Limiting**:
   - Endpoints `/register` and `/login` are restricted to 10 requests per 15 minutes per IP.
   - Endpoints `/forgot-password` are limited to 3 attempts per hour.
