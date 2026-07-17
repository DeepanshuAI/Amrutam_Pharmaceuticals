# Amrutam Telemedicine Platform

Amrutam is a production-grade, highly scalable telemedicine platform. It integrates secure identity verification, detailed doctor profiling, automated availability slot schedulers, and a highly concurrent, idempotent appointment booking engine.

---

## 1. Project Features

- **Identity & RBAC**: Authenticated registration/login with 3 user roles (`PATIENT`, `DOCTOR`, `ADMIN`).
- **Security**: JWT tokens rotation, password hashing (`bcrypt`), and account lockouts on brute-force attempts.
- **Doctor Profiles & Directory**: Verified doctor profiles (admin verification flow), keyword search, and filters.
- **Booking Engine**: Highly concurrent `FOR UPDATE NOWAIT` slot row-locks, idempotency cache lookup, and automatic 10-minute reservation timeouts.
- **Observability**: Structured logs, correlation IDs, health endpoint checks.
- **Responsive UI**: Glassmorphic dashboard screens, checkout forms, timers, and charts.

---

## 2. Tech Stack

### Frontend
- React 19 (SPA)
- TypeScript
- Vite
- Tailwind CSS
- React Router (v7)
- TanStack Query (v5)
- Axios & React Hook Form
- Lucide React Icons

### Backend
- Node.js & Express.js
- TypeScript
- PostgreSQL & Prisma ORM
- Redis & BullMQ (for expiration timers)
- JWT (`jsonwebtoken` & `bcrypt`)
- Pino Logger (structured logs)
- Zod (payload validation)

---

## 3. Folder Structure

```
amrutam/
├── backend/            # Express REST API codebase
│   ├── src/
│   │   ├── config/     # Database, env variables, logger config
│   │   ├── middleware/ # Auth, rate limit, error handler, idempotency
│   │   ├── modules/    # Module domain routes, service, repo layers
│   │   ├── services/   # Caching, queues, notifications
│   │   └── app.ts      # Server initializer
│   ├── prisma/         # Prisma migrations and schema
│   └── tests/
├── frontend/           # React SPA Client codebase
│   ├── src/
│   │   ├── api/        # Axios API clients
│   │   ├── components/ # Shared UI & layout components
│   │   ├── pages/      # Patient, Doctor, and Admin screens
│   │   └── App.tsx     # Route definitions
│   └── public/
├── docs/               # Architecture documents and sequences
├── docker-compose.yml  # Dev/Production multi-container orchestration
└── README.md
```

---

## 4. Local Setup & Commands

### Backend Setup
1. Copy env example and configure variables:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Install dependencies & generate client:
   ```bash
   npm install
   npx prisma migrate dev --name init
   npx prisma generate
   ```
3. Run services:
   ```bash
   npm run dev        # Development mode (reload active)
   npm run build      # Compile production build
   npm run start      # Run production build
   npm run test       # Run integration test suites
   ```

### Frontend Setup
1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Run Vite dev server:
   ```bash
   npm run dev        # Runs on http://localhost:5173
   npm run build      # Produces optimized dist/ folder
   ```

---

## 5. Deployment with Docker

Start the complete application stack (PostgreSQL + Redis + Backend API + Frontend Served via Nginx) locally with:
```bash
docker-compose up --build -d
```
Access the application at `http://localhost`.
