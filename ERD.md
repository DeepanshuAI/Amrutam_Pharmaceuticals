# Database Entity Relationship Diagram (ERD.md)

This document contains the visual entity relationships and database schema definitions for the Amrutam Telemedicine Platform.

---

## 1. Mermaid Entity Relationship Diagram

```mermaid
erDiagram
    User ||--|| Profile : has
    User ||--|| Doctor : "is (as role=DOCTOR)"
    User ||--o{ Appointment : "books (as PATIENT)"
    Doctor ||--o{ AvailabilitySlot : Schedules
    Doctor ||--o{ Appointment : "attends (as DOCTOR)"
    AvailabilitySlot ||--o| Appointment : "fills"
    User ||--o{ AuditLog : triggers
    User ||--o{ IdempotencyRecord : scopes

    User {
        uuid id PK
        string email UK
        string passwordHash
        string role "Enum: PATIENT | DOCTOR | ADMIN"
        string status "Enum: ACTIVE | INACTIVE | SUSPENDED"
        boolean emailVerified
        boolean mfaEnabled
        string refreshTokenHash
        integer failedLoginAttempts
        datetime lockedUntil
        datetime createdAt
        datetime updatedAt
    }

    Profile {
        uuid id PK
        uuid userId FK
        string firstName
        string lastName
        string phoneNumber
        string gender
        datetime dateOfBirth
        string profileImage
        string address
        string city
        string state
        string country
        string postalCode
        string bio
        datetime createdAt
        datetime updatedAt
    }

    Doctor {
        uuid id PK
        uuid userId FK "1:1 User"
        string specialization
        string qualifications
        integer yearsOfExperience
        float consultationFee
        string biography
        string clinicName
        string consultationMode "Enum: VIDEO | IN_CLINIC"
        string[] languages
        float averageRating
        integer totalReviews
        boolean verified
        datetime createdAt
        datetime updatedAt
    }

    AvailabilitySlot {
        uuid id PK
        uuid doctorId FK
        datetime startTime
        datetime endTime
        string status "Enum: AVAILABLE | RESERVED | BOOKED | BLOCKED"
        datetime createdAt
        datetime updatedAt
    }

    Appointment {
        uuid id PK
        uuid patientId FK
        uuid doctorId FK
        uuid slotId FK "1:1 Slot"
        string status "Enum: RESERVED | PAYMENT_PENDING | CONFIRMED | CONSULTATION_STARTED | COMPLETED | CANCELLED"
        string notes
        string cancellationReason
        string paymentReference
        string idempotencyKey
        datetime reservedAt
        datetime confirmedAt
        datetime startedAt
        datetime completedAt
        datetime cancelledAt
        datetime scheduledStart
        datetime scheduledEnd
        datetime createdAt
        datetime updatedAt
    }

    IdempotencyRecord {
        uuid id PK
        uuid userId FK
        string key
        string requestHash
        json response
        datetime expiresAt
        datetime createdAt
    }

    AuditLog {
        uuid id PK
        uuid userId FK
        string action
        string details
        string ipAddress
        datetime createdAt
    }
```
