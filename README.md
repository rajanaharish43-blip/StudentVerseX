# StudentVerse X

**Everything a student needs, in one place.**

StudentVerse X is a full-stack student productivity and academic management platform built with React, Vite, Tailwind CSS, Supabase (Auth, PostgreSQL with Row Level Security, Storage), and an Express.js AI Study Assistant API proxy.

---

## Key Features

- **Authentication & Security**: Email/password registration, email verification, login, forgot/reset password, session persistence, and protected routes via Supabase Auth + PostgreSQL RLS.
- **Student Dashboard**: Real-time statistics computed directly from database records (notes, pending/completed assignments, today's schedule, weekly study productivity, upcoming deadlines).
- **Notes Hub**: Create, edit, delete, bookmark, search, filter by subject, upload documents (`note-documents` bucket), and preview PDFs/images inline.
- **Assignments & Tasks**: Priorities (`low`, `medium`, `high`, `urgent`), statuses (`pending`, `in_progress`, `completed`), deadline sorting, overdue detection, and live dashboard synchronization.
- **Study Planner**: Daily and weekly schedule views with timezone-safe `HH:MM` duration calculation and completion tracking.
- **AI Study Assistant**: Dedicated server-side Express proxy (`/api/ai/chat`) verifying Supabase JWTs so AI API keys never reach the browser, with persisted conversation threads in `ai_chat_history`.
- **Study Groups**: Discover public groups, create cohorts, join/leave groups, and share academic links/notes strictly scoped by membership RLS policies.
- **Notifications, Profile & Settings**: Automated deadline and study reminders, unread badge tracking, avatar upload, theme switching (light/dark/system), and notification preferences.

---

## Project Structure

```text
studentverseX/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── public/
│   ├── src/
│   │   ├── components/      # Reusable UI & branding components
│   │   ├── contexts/        # Auth, Theme, and Toast contexts
│   │   ├── layouts/         # PublicLayout & DashboardLayout
│   │   ├── lib/             # Supabase client initialization
│   │   ├── pages/           # Public & authenticated pages
│   │   ├── routes/          # ProtectedRoute guard
│   │   ├── services/        # Supabase & API service modules
│   │   ├── styles/          # Tailwind CSS & design tokens
│   │   ├── test/            # Vitest unit & route tests
│   │   └── utils/           # Timezone-safe date/duration helpers
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/                  # Express.js AI Study Assistant backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── .dockerignore
│   ├── .env.example
│   ├── app.js
│   ├── Dockerfile
│   ├── package.json
│   ├── render.yaml
│   └── server.js
├── database/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_storage_buckets.sql
│   │   └── 003_contact_messages.sql
│   └── schema.sql
├── docs/
│   ├── DATABASE_SETUP.md
│   └── DEPLOYMENT.md
└── .gitignore
```

---

## Local Setup

### 1. Configure Supabase Database
Follow [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md) to run `database/migrations/001_initial_schema.sql`, `database/migrations/002_storage_buckets.sql`, and `database/migrations/003_contact_messages.sql` in your Supabase SQL Editor.

### 2. Configure Environment Variables
```bash
cp client/.env.example client/.env
cp server/.env.example server/.env
```
Fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally `VITE_SUPPORT_EMAIL` in `client/.env`, and matching `SUPABASE_URL`, `SUPABASE_ANON_KEY`, plus `GEMINI_API_KEY` (or `OPENAI_API_KEY`) in `server/.env`.

### 3. Install & Run
```bash
# Install dependencies (already installed if bootstrapped)
npm --prefix client install
npm --prefix server install

# Run backend API server (http://localhost:5000)
npm --prefix server run dev

# Run frontend Vite app (http://localhost:5173)
npm --prefix client run dev
```

### 4. Run Tests & Production Build
```bash
# Frontend tests & production build
npm --prefix client test
npm --prefix client run lint
npm --prefix client run build

# Backend tests
npm --prefix server test
```

For production deployment instructions, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
