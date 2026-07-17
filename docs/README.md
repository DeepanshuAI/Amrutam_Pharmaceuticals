# Amrutam

> A production-grade telemedicine platform connecting patients with healthcare professionals through secure, real-time digital consultations.

---

## Overview

Amrutam is a full-stack telemedicine application designed for high availability, security, and developer velocity. The platform supports patient registration, doctor scheduling, video consultations, prescription management, and more — built to scale from day one.

---

## Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| Framework | React 19 |
| Language | TypeScript 5 (strict) |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Routing | React Router v7 |
| Data Fetching | TanStack Query v5 |
| HTTP Client | Axios |
| Forms | React Hook Form + Zod |

### Backend
| Layer | Technology |
|---|---|
| Runtime | Node.js LTS (v20+) |
| Framework | Express 4 |
| Language | TypeScript 5 (strict) |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 |
| Auth | JWT (access + refresh) |
| Hashing | bcrypt |
| Logging | Pino |
| Validation | Zod |
| Security | Helmet + CORS |

---

## Monorepo Structure

```
amrutam/
├── backend/          # Express REST API
├── frontend/         # React SPA
├── docs/             # Architecture documentation
└── docker/           # Container configuration (deployment)
```

---

## Local Installation

### Prerequisites

- **Node.js** >= 20 (LTS)
- **npm** >= 10
- **PostgreSQL** >= 16

### 1. Clone the repository

```bash
git clone <repo-url>
cd amrutam
```

### 2. Set up the Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your database credentials and secrets
npm install
npm run prisma:generate
npm run dev
```

Backend API: `http://localhost:4000`

### 3. Set up the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

---

## Development Scripts

### Backend (`backend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start API with hot-reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run typecheck` | Type-check without emitting |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Run database migrations (dev) |
| `npm run prisma:studio` | Open Prisma Studio |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |

---

## Environment Variables

See [`backend/.env.example`](./backend/.env.example) for the complete reference.

---

## Architecture

Amrutam follows **Clean Architecture** with a **feature-module** structure:

```
src/
├── modules/          # Feature modules (auth, patients, doctors, etc.)
│   └── <feature>/
│       ├── <feature>.controller.ts
│       ├── <feature>.service.ts
│       ├── <feature>.repository.ts
│       ├── <feature>.router.ts
│       └── <feature>.validator.ts
├── config/           # Environment and database configuration
├── middleware/       # Cross-cutting Express middleware
├── types/            # Shared TypeScript interfaces
├── utils/            # Pure utility functions
└── logger/           # Pino logger instance
```

---

## Phases

| Phase | Status | Description |
|---|---|---|
| 1 | ✅ Complete | Project initialization & foundation |
| 2 | ✅ Complete | Authentication (JWT + refresh tokens) & User Management |
| 3 | 🔜 Planned | Patient & Doctor modules |
| 4 | 🔜 Planned | Appointment scheduling |
| 5 | 🔜 Planned | Video consultation integration |
| 6 | 🔜 Planned | Prescription management |

---

## License

MIT © Amrutam Team
