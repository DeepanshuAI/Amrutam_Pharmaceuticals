# 🩺 Amrutam Telemedicine Platform

<div align="center">

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript)

**A production-grade full-stack telemedicine platform built with React, Node.js, Express, PostgreSQL, Prisma, Redis, and TypeScript.**

Secure authentication • Doctor verification • High-concurrency booking engine • Role-based access • Dockerized deployment

[Live Demo](#) • [Documentation](#) • [Architecture](#architecture) • [API](#api-overview)

</div>

---

# 📖 Overview

Amrutam is a modern telemedicine platform designed to simulate production-level healthcare software architecture.

The platform enables patients to securely discover verified doctors, schedule appointments, manage bookings, and interact through a scalable backend architecture while administrators verify doctors and oversee the platform.

Unlike a typical CRUD project, this application focuses on real-world backend engineering concepts including concurrency control, idempotent requests, reservation expiration, role-based authorization, structured logging, and containerized deployment.

---

# ✨ Features

## 🔐 Authentication & Security

- JWT Authentication
- Refresh Token Rotation
- Secure Password Hashing (bcrypt)
- Account Lockout Protection
- Role-Based Authorization (Patient • Doctor • Admin)

---

## 👨‍⚕️ Doctor Management

- Doctor Registration
- Admin Verification Workflow
- Professional Profile Management
- Doctor Directory
- Search & Filtering

---

## 📅 Appointment Booking

- Concurrent Booking Engine
- PostgreSQL Row-Level Locking
- Idempotent Booking Requests
- Reservation Timeout System
- Slot Availability Management

---

## 📊 Admin Features

- Doctor Verification
- User Management
- Platform Monitoring

---

## 📈 Observability

- Structured Logging
- Correlation IDs
- Health Check Endpoints
- Error Monitoring

---

## 🎨 Frontend

- Responsive Dashboard
- Glassmorphism UI
- Appointment Timers
- Checkout Forms
- Charts & Statistics

---

# 🏗 Architecture

```
                    React + Vite
                          │
                          │
                   Axios REST API
                          │
                          ▼
                 Express.js Backend
                          │
        ┌─────────────────┼──────────────────┐
        │                 │                  │
        ▼                 ▼                  ▼
     PostgreSQL        Redis             BullMQ
        │
        ▼
     Prisma ORM
```

---

# 🛠 Tech Stack

## Frontend

- React 19
- TypeScript
- Vite
- Tailwind CSS
- React Router v7
- TanStack Query
- Axios
- React Hook Form
- Lucide Icons

---

## Backend

- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis
- BullMQ
- JWT
- bcrypt
- Zod
- Pino Logger

---

# 🚀 Technical Highlights

✔ Modular Architecture

✔ Repository-Service Pattern

✔ JWT Authentication

✔ Role-Based Access Control

✔ PostgreSQL

✔ Prisma ORM

✔ Redis Cache

✔ BullMQ Queue Processing

✔ Request Validation with Zod

✔ Docker Support

✔ Structured Logging

✔ Health Monitoring

✔ High-Concurrency Booking

✔ Idempotent APIs

---

# 📂 Project Structure

```
amrutam/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── services/
│   │   └── app.ts
│   │
│   ├── prisma/
│   └── tests/
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.tsx
│   │
│   └── public/
│
├── docs/
│
├── docker-compose.yml
│
└── README.md
```

---

# 🔌 API Overview

## Authentication

```
POST /auth/register

POST /auth/login

POST /auth/refresh
```

---

## Doctors

```
GET /doctors

GET /doctors/:id

PUT /doctor/profile

PATCH /doctor/verify
```

---

## Appointments

```
POST /appointments

GET /appointments

PATCH /appointments/:id

DELETE /appointments/:id
```

---

# 🐳 Running with Docker

Clone the repository

```bash
git clone <repository-url>
cd amrutam
```

Start the complete application stack

```bash
docker-compose up --build -d
```

Services started:

- PostgreSQL
- Redis
- Backend API
- Frontend (Nginx)

Application:

```
http://localhost
```

---

# 💻 Local Development

## Backend

```bash
cd backend

cp .env.example .env

npm install

npx prisma migrate dev

npx prisma generate

npm run dev
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

---

# 📦 Environment Variables

Example

```
DATABASE_URL=

JWT_SECRET=

REDIS_URL=

PORT=
```

---

# ⚡ Engineering Decisions

This project was designed to demonstrate production-ready backend engineering practices rather than simply implementing CRUD operations.

Key design considerations include:

- Concurrent-safe appointment booking using PostgreSQL row locking.
- Idempotent booking requests to prevent duplicate appointments.
- Reservation timeout management with BullMQ workers.
- Modular backend architecture for maintainability.
- Secure authentication using JWT and bcrypt.
- Validation using Zod to ensure API reliability.
- Structured logging with correlation IDs for easier debugging.

---

# 📸 Screenshots

> Add screenshots here.

- Login Page
- Patient Dashboard
- Doctor Dashboard
- Appointment Booking
- Admin Panel

---

# 🚧 Future Improvements

- Video Consultation
- Payment Gateway Integration
- Push Notifications
- Email Notifications
- CI/CD Pipeline
- Kubernetes Deployment
- Monitoring with Prometheus & Grafana
- WebSocket Real-Time Updates

---

# 👨‍💻 Author

**Deepanshu Yadav**

- GitHub: https://github.com/DeepanshuAI
- LinkedIn: https://linkedin.com/in/deepanshu-yadav-484a82270
- Portfolio: https://portfolio-xi-ecru-y3h6r854d4.vercel.app

---

## ⭐ If you found this project useful, consider giving it a star!
