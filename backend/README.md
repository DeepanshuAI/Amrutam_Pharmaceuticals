# Amrutam — Backend API

> Production-grade telemedicine REST API built with Node.js, Express, TypeScript, PostgreSQL, and Prisma.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js LTS (v20+) |
| Framework | Express 4 |
| Language | TypeScript 5 (strict) |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 |
| Auth | JWT (access + refresh tokens) |
| Hashing | bcrypt |
| Logging | Pino + pino-http |
| Validation | Zod |
| Security | Helmet, CORS |
| Compression | compression |
| Linting | ESLint 9 (flat config) |
| Formatting | Prettier |
| Dev Runner | tsx (watch mode) |

---

## Local Installation

### Prerequisites

- Node.js >= 20
- npm >= 10
- PostgreSQL 16 running locally

### Steps

```bash
# 1. Clone the repository
git clone <repo-url>
cd amrutam/backend

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env and fill in DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET

# 4. Generate Prisma Client
npm run prisma:generate

# 5. Run migrations (once you have models)
npm run prisma:migrate

# 6. Start the development server
npm run dev
```

The API will be available at `http://localhost:4000`.

---

## Folder Structure

```
backend/
├── prisma/
│   └── schema.prisma       # Database schema and Prisma config
├── src/
│   ├── config/
│   │   ├── env.ts          # Zod-validated environment variables
│   │   └── database.ts     # Prisma singleton + connect/disconnect
│   ├── logger/
│   │   └── index.ts        # Pino logger instance
│   ├── middleware/
│   │   ├── errorHandler.ts # Global error handler + AppError class
│   │   └── notFound.ts     # 404 catch-all middleware
│   ├── modules/
│   │   └── health/         # Health check endpoint (GET /api/v1/health)
│   ├── routes/
│   │   └── index.ts        # Root API router (/api/v1)
│   ├── types/
│   │   └── index.ts        # Shared TypeScript types
│   ├── utils/
│   │   └── response.ts     # Controller response helpers
│   ├── app.ts              # Express application factory
│   └── server.ts           # HTTP server + graceful shutdown
├── tests/                  # Unit and integration tests
├── scripts/                # Utility scripts
├── public/                 # Static assets
├── .env.example            # Environment variable template
├── .gitignore
├── .prettierrc
├── eslint.config.js
├── package.json
└── tsconfig.json
```

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start development server with hot-reload (tsx watch) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run compiled production build |
| `npm run typecheck` | Type-check without emitting files |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm run format` | Format with Prettier |
| `npm run format:check` | Check Prettier formatting |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Run dev migrations |
| `npm run prisma:migrate:prod` | Deploy migrations in production |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run clean` | Remove `dist/` directory |

---

## Environment Variables

See [.env.example](./.env.example) for full documentation.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `PORT` | ✅ | API server port (default: 4000) |
| `JWT_SECRET` | ✅ | Access token signing secret (≥32 chars) |
| `JWT_REFRESH_SECRET` | ✅ | Refresh token signing secret (≥32 chars) |
| `JWT_EXPIRES_IN` | ✅ | Access token expiry (e.g. `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | ✅ | Refresh token expiry (e.g. `7d`) |
| `NODE_ENV` | ✅ | `development` \| `production` \| `test` |
| `CORS_ORIGIN` | ✅ | Comma-separated allowed origins |
| `LOG_LEVEL` | ✅ | `trace` \| `debug` \| `info` \| `warn` \| `error` \| `fatal` |

---

## Architecture

The backend follows **Clean Architecture** principles:

- **Routes** → define HTTP endpoints and delegate to controllers
- **Controllers** → handle request/response, call services
- **Services** → encapsulate business logic, call repositories
- **Repositories** → data-access layer, interact with Prisma
- **Validators** → Zod schemas for request validation
- **Modules** → feature-scoped grouping of the above

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/health` | System health check |
