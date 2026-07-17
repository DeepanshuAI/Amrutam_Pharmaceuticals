# Deployment Guide (DEPLOYMENT.md)

This guide provides instructions for deploying the Amrutam Telemedicine Platform to native local host systems or Docker-containerized production environments.

---

## 1. Prerequisites

Ensure you have the following installed on the target environment:
- Node.js LTS (v20+ recommended)
- PostgreSQL (v15+)
- Redis (optional for development fallbacks, required for multi-instance scaling)

---

## 2. Option A: Native Local Deployment

Follow these steps to build and run the services directly on your machine:

### A. Environment Settings
Configure `.env` in the `backend/` folder (refer to [SECURITY.md](file:///c:/Users/dell/OneDrive/Desktop/assignment/SECURITY.md) for variable keys).

### B. Database Migration & Prisma Generation
```bash
cd backend
npm install
npx prisma migrate deploy
npx prisma generate
```

### C. Build & Run Services
To run the production build locally:
```bash
# Build & start Backend
cd backend
npm run build
npm run start

# Build & preview Frontend
cd ../frontend
npm install
npm run build
npm run preview
```

---

## 3. Option B: Docker Container Deployment

We package both services using multi-stage Docker builds.

### A. Run with Docker Compose
From the workspace root directory, start the entire stack (PostgreSQL + Redis + Backend API + Nginx Static Frontend) with:
```bash
docker-compose up --build -d
```

### B. Access URLs
- **Frontend SPA**: `http://localhost`
- **Backend API**: `http://localhost/api/v1`
- **Database (PostgreSQL)**: `localhost:5432` (restricted to Docker internal network inside docker-compose default profile)

---

## 4. Scaling, Database Migrations & Backups

### Migrations in Production
During rolling container deployments:
1. Run database migrations first using a one-off task runner:
   ```bash
   docker run --rm -e DATABASE_URL=prod_url amrutam-backend npx prisma migrate deploy
   ```
2. Deploy new version application containers once the schema updates are completed.

### Database Backups
Schedule daily logic dumps using `pg_dump`:
```bash
pg_dump -U postgres -h localhost amrutam > backup_$(date +%F).sql
```
Compress and upload files to secure bucket storage (e.g. AWS S3).
