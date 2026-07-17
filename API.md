# REST API Specifications (API.md)

This document contains specs, payloads, and response structures for all API endpoints in the Amrutam Telemedicine Platform.

---

## 1. Authentication System

### Register User
* **Method**: `POST`
* **Path**: `/api/v1/auth/register`
* **Authentication**: None
* **Request Body**:
  ```json
  {
    "email": "patient@amrutam.com",
    "password": "TestPassword@123",
    "role": "PATIENT",
    "firstName": "Jane",
    "lastName": "Doe"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "e8a93e3d-71b3-4fdb-a2d9-e932b1ff1e60",
      "email": "patient@amrutam.com",
      "role": "PATIENT"
    },
    "message": "User registered successfully"
  }
  ```

### Login
* **Method**: `POST`
* **Path**: `/api/v1/auth/login`
* **Authentication**: None
* **Request Body**:
  ```json
  {
    "email": "patient@amrutam.com",
    "password": "TestPassword@123"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "e8a93e3d-71b3-4fdb-a2d9-e932b1ff1e60",
        "email": "patient@amrutam.com",
        "role": "PATIENT"
      },
      "tokens": {
        "accessToken": "eyJhbGciOi...",
        "refreshToken": "eyJhbGciOi..."
      }
    }
  }
  ```

### Token Refresh
* **Method**: `POST`
* **Path**: `/api/v1/auth/refresh`
* **Authentication**: None
* **Request Body**:
  ```json
  {
    "refreshToken": "eyJhbGciOi..."
  }
  ```
* **Response (200 OK)**: Returns new Access and Refresh tokens (rotating the old refresh token).

---

## 2. Doctor Directory & Management

### Search Doctors
* **Method**: `GET`
* **Path**: `/api/v1/doctors` or `/api/v1/doctors/search`
* **Authentication**: None
* **Query Parameters**:
  - `specialization` (string)
  - `consultationMode` (`VIDEO` / `IN_CLINIC`)
  - `minFee` (number)
  - `maxFee` (number)
  - `language` (string)
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "doctor-id-uuid",
        "specialization": "Dermatology",
        "consultationFee": 600,
        "user": { "firstName": "John", "lastName": "Doe" }
      }
    ]
  }
  ```

### Upsert Doctor Profile
* **Method**: `PUT`
* **Path**: `/api/v1/doctors/profile`
* **Authentication**: JWT (`DOCTOR` role only)
* **Request Body**:
  ```json
  {
    "specialization": "Cardiology",
    "qualifications": "MD, DM",
    "yearsOfExperience": 12,
    "consultationFee": 800,
    "consultationMode": "VIDEO",
    "languages": ["English", "Hindi"]
  }
  ```

---

## 3. Availability Scheduling

### Create Availability Slots
* **Method**: `POST`
* **Path**: `/api/v1/doctors/availability`
* **Authentication**: JWT (`DOCTOR` role only)
* **Request Body (Single Slot)**:
  ```json
  {
    "type": "SINGLE",
    "date": "2026-07-15",
    "startTime": "09:00",
    "endTime": "09:30"
  }
  ```

### Get Own Availability
* **Method**: `GET`
* **Path**: `/api/v1/doctors/availability`
* **Authentication**: JWT (`DOCTOR` role only)

---

## 4. Booking Engine

### Reserve Slot
* **Method**: `POST`
* **Path**: `/api/v1/bookings`
* **Authentication**: JWT (`PATIENT` role only)
* **Headers**: `Idempotency-Key` (UUID)
* **Request Body**:
  ```json
  {
    "slotId": "slot-uuid-here"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "appointment-uuid",
      "status": "RESERVED",
      "reservedAt": "2026-07-14T15:00:00Z"
    },
    "message": "Slot reserved. Complete payment within 10 minutes."
  }
  ```

### Confirm Booking (Payment Webhook Stub)
* **Method**: `POST`
* **Path**: `/api/v1/bookings/:id/confirm`
* **Authentication**: JWT (`PATIENT` role only)
* **Request Body**:
  ```json
  {
    "paymentReference": "PAY_REF_987654"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "appointment-uuid",
      "status": "CONFIRMED"
    }
  }
  ```

### Cancel Booking
* **Method**: `DELETE`
* **Path**: `/api/v1/bookings/:id`
* **Authentication**: JWT (Patient or Doctor associated with booking)
* **Request Body**:
  ```json
  {
    "reason": "Patient conflict"
  }
  ```
* **Response (200 OK)**: Returns appointment object updated to `CANCELLED` and sets the slot back to `AVAILABLE`.
