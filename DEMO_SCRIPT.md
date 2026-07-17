# 5-Minute Walkthrough Demo Script (DEMO_SCRIPT.md)

This script is designed for a 5-minute technical demo of the Amrutam Telemedicine Platform.

---

## 1. Project Introduction (0:00 - 0:30)
- **Goal**: Present the product name, core objectives, and mission.
- **Narrative**:
  > "Welcome to the demo of Amrutam, a production-grade telemedicine platform. Amrutam provides a highly concurrent, idempotent, and secure ecosystem connecting Patients, Doctors, and Administrators. Today, we'll walk through the architecture, core lifecycles, and demonstrate our high-concurrency race condition protections."

---

## 2. Architecture & Folder Structure (0:30 - 1:00)
- **Visuals**: Show folder tree structure and database ERD (`ERD.md`).
- **Narrative**:
  > "Amrutam is structured as a decoupled React 19 SPA and a TypeScript Express.js API. The backend follows a strict layered architecture: Routes bind middlewares, Controllers handle request/response mappings, Services execute business rules, and Repositories run transactional database queries. We use Redis for caching and BullMQ for expiration queues."

---

## 3. User Registration, Login & RBAC (1:00 - 1:30)
- **Step-by-step**:
  1. Open frontend login screen (`http://localhost:5173/login`).
  2. Click "Register as Doctor" and fill details: `doctor.demo@amrutam.com`.
  3. Login with credentials. Show the Dashboard.
- **Narrative**:
  > "Here, we register a new doctor account. Authentication uses secure bcrypt password hashing. When logging in, we issue short-lived JWT access tokens and long-lived refresh tokens. These tokens use token rotation to protect session integrity."

---

## 4. Doctor Verification & Availability (1:30 - 2:15)
- **Step-by-step**:
  1. Go to Doctor Dashboard → fill specialization: *Cardiology*, consultation fee: *500*.
  2. Show that search directory doesn't list the doctor yet (unverified doctor is hidden).
  3. Log in as Admin (`admin@amrutam.com` or similar admin credential).
  4. Navigate to Admin Console → Verify the doctor.
  5. Go back to search directory → Doctor now appears!
  6. Log in as Doctor → go to Availability Page → Generate weekly slots template.
- **Narrative**:
  > "Unverified doctors are shielded from the directory by default. When an administrator verifies the doctor profile, the change propagates, and search query cache invalidates dynamically. The doctor can then generate slots for the upcoming weeks."

---

## 5. Booking Flow, Idempotency & Concurrency (2:15 - 4:00)
- **Step-by-step**:
  1. Log in as Patient → search Cardiology → select Doctor profile.
  2. Select an AVAILABLE slot → click "Book Consultation".
  3. Show the checkout screen with the 10-minute timer.
  4. **Demonstrate Idempotency**: Press checkout again or trigger retries → explain that the custom header `Idempotency-Key` serves the cached response without creating multiple appointments.
  5. **Demonstrate Concurrency**: Explain the test execution where 100 concurrent requests compete for the same slot. Show the lock logs showing exactly 1 success and 99 conflicts.
- **Narrative**:
  > "When reserving a slot, we start a transactional block with a raw Postgres row-lock (`FOR UPDATE NOWAIT`) preventing race conditions. In addition, we require an `Idempotency-Key` header on all booking actions to defend against double billing or retries."

---

## 6. Audit Logs, Admin Dashboard & Tests (4:00 - 4:45)
- **Step-by-step**:
  1. Open Admin Dashboard → show the Analytics metrics (total revenue, active user counts, specialization bars).
  2. Click Audit Logs → show user registration, login, and profile modification actions.
  3. Show the console running the test command: `npm run test`.
- **Narrative**:
  > "Administrators have access to real-time analytics and detailed Audit Logs showing user actions. Lastly, we run our full test suite. 22/22 integration and concurrent tests pass in under 11 seconds, ensuring complete build stability."

---

## 7. Conclusion (4:45 - 5:00)
- **Narrative**:
  > "Amrutam is a robust, secure, and production-ready system prepared for scalable deployment. Thank you for your time!"
