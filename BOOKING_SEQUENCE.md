# Booking Engine Sequence Diagram (BOOKING_SEQUENCE.md)

This document maps out the sequence of operations, validation checks, database locks, and background jobs running during a booking request on the Amrutam Telemedicine Platform.

---

## 1. Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient (Browser)
    participant Auth as Auth & Idempotency Middleware
    participant API as Booking Controller / Service
    participant Repo as Booking Repository
    participant DB as PostgreSQL DB
    participant Queue as Queue Service (BullMQ)

    Patient->>Auth: POST /api/v1/bookings<br/>Headers: [Authorization, Idempotency-Key]
    
    rect rgb(240, 240, 240)
        Note over Auth, DB: Idempotency Verification Phase
        Auth->>DB: Check if Idempotency-Key + SHA256(key + userId) exists
        alt Key Exists (Cached Response Available)
            DB-->>Auth: Cached response payload
            Auth-->>Patient: Return cached 201/409 response
        else Key In-Flight (Processing)
            Auth-->>Patient: Return 409 Conflict (Request in flight)
        else Key Not Found
            Auth->>Auth: Lock key state as in-flight
        end
    end

    rect rgb(220, 240, 255)
        Note over API, DB: Transactional Booking Engine Phase
        API->>Repo: bookSlot(patientId, slotId)
        Repo->>DB: BEGIN Transaction (Isolation: Serializable)
        Repo->>DB: SELECT status FROM AvailabilitySlot WHERE id = slotId FOR UPDATE NOWAIT
        
        alt Slot is AVAILABLE (Lock Succeeded)
            DB-->>Repo: Slot status is AVAILABLE
            Repo->>DB: UPDATE AvailabilitySlot SET status = 'RESERVED'
            Repo->>DB: INSERT INTO Appointment (status = 'RESERVED')
            Repo->>DB: COMMIT Transaction
            DB-->>Repo: Success
            
            Repo->>Queue: scheduleReservationTimeout(appointmentId, delay = 10m)
            Queue-->>Repo: Timeout Job Queued
            
            Repo-->>API: Reserved Appointment Object
            API->>DB: Write completed response to IdempotencyRecord
            API-->>Patient: 201 Created (Reserved, timer started)

        else Slot is Already Locked / RESERVED / BOOKED
            DB-->>Repo: Throw lock failure (55P03) / Conflict Error
            Repo->>DB: ROLLBACK Transaction
            
            rect rgb(255, 230, 230)
                Note over Repo, DB: Retry Loop (Up to 3 times)
                Repo->>Repo: Exponential back-off delay (50ms)
                Repo->>DB: Retry Transaction...
            end
            
            Repo-->>API: Throw SLOT_CONFLICT / SLOT_NOT_AVAILABLE
            API->>DB: Write error response to IdempotencyRecord
            API-->>Patient: 409 Conflict (Slot unavailable)
        end
    end

    rect rgb(255, 245, 220)
        Note over Queue, DB: Expiration Phase (10 minutes later)
        Queue->>Queue: Timer expires (10 minutes)
        Queue->>DB: Check Appointment status
        alt Appointment status is still RESERVED (No Payment completed)
            Queue->>DB: UPDATE Appointment SET status = 'CANCELLED'
            Queue->>DB: UPDATE AvailabilitySlot SET status = 'AVAILABLE'
            Queue->>Queue: Publish cancellation audit logs/notices
        else Appointment status is CONFIRMED / PAYMENT_PENDING
            Queue->>Queue: Do nothing (keep reservation)
        end
    end
```
