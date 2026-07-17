# Amrutam — Frontend

> React 19 + Vite SPA for the Amrutam Telemedicine Platform.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Language | TypeScript 5 (strict) |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Routing | React Router v7 |
| Data Fetching | TanStack Query v5 |
| HTTP Client | Axios |
| Forms | React Hook Form + Zod + @hookform/resolvers |

---

## Local Installation

### Prerequisites

- Node.js >= 20
- npm >= 10
- Backend running at `http://localhost:4000`

### Steps

```bash
# 1. Navigate to frontend directory
cd amrutam/frontend

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

The app will be available at `http://localhost:5173`.  
API requests to `/api/*` are proxied to `http://localhost:4000`.

---

## Folder Structure

```
frontend/
├── src/
│   ├── api/
│   │   └── client.ts       # Axios instance with interceptors
│   ├── assets/             # Static assets (images, fonts, etc.)
│   ├── components/         # Shared, reusable UI components
│   ├── context/            # React context providers
│   ├── hooks/              # Custom React hooks
│   ├── layouts/            # Page layout wrappers
│   ├── pages/              # Route-level page components
│   ├── routes/             # Route definitions and guards
│   ├── services/           # Business logic calling api/client
│   ├── types/
│   │   └── index.ts        # Shared TypeScript types
│   ├── utils/              # Pure utility functions
│   ├── App.tsx             # Root component with route tree
│   ├── index.css           # Global styles (Tailwind v4)
│   └── main.tsx            # Application entry point
├── public/                 # Public static files
├── tsconfig.app.json       # TypeScript config for app source
├── tsconfig.json           # TypeScript project references root
├── tsconfig.node.json      # TypeScript config for Vite config
└── vite.config.ts          # Vite + Tailwind configuration
```

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run build` | Type-check + production build |
| `npm run preview` | Preview production build locally |

---

## API Client

All HTTP requests use the pre-configured Axios client at `src/api/client.ts`:

```ts
import { apiClient } from '@/api/client';

const data = await apiClient.get('/users');
```

The client:
- Points to `/api/v1` by default (proxied to backend in dev)
- Attaches `Authorization: Bearer <token>` automatically
- Clears stale tokens on 401 responses

---

## Styling

Tailwind CSS v4 is configured via `@tailwindcss/vite` — **no `tailwind.config.js` is required**. Custom design tokens (brand colors, typography) are defined in `src/index.css` using the `@theme` directive.

```css
/* Example: using brand colors */
<div class="bg-brand-500 text-white">
```
