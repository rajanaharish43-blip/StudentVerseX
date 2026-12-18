# Supabase Database & Auth Setup Guide

## 1. Create a Supabase Project
1. Sign in to [Supabase](https://supabase.com) and create a new project.
2. Open **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL` / `SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY` / `SUPABASE_ANON_KEY`)
   - Never expose your `service_role` key in `client/` or commit `.env` files.

## 2. Run Database Migrations
Open **SQL Editor** in your Supabase dashboard and execute the migration files in order:
1. [`database/migrations/001_initial_schema.sql`](../database/migrations/001_initial_schema.sql) — Creates all 10 tables (`profiles`, `user_settings`, `notes`, `tasks`, `study_sessions`, `study_groups`, `group_members`, `group_resources`, `notifications`, `ai_chat_history`), constraints, indexes, triggers, and Row Level Security (RLS) policies.
2. [`database/migrations/002_storage_buckets.sql`](../database/migrations/002_storage_buckets.sql) — Creates the `note-documents` (private) and `avatars` (public read, owner write) storage buckets and path-scoped RLS policies.
3. [`database/migrations/003_contact_messages.sql`](../database/migrations/003_contact_messages.sql) — Creates `contact_messages` so public Contact page submissions are stored privately for you to read in Supabase Table Editor.

*(Alternatively, paste `database/schema.sql` once for an idempotent full setup.)*

## 3. Configure Supabase Auth URLs
Under **Authentication → URL Configuration**:
- **Site URL**: `http://localhost:5173` (update to your Vercel production URL when deploying)
- **Redirect URLs**:
  - `http://localhost:5173/reset-password`
  - `http://localhost:5173/login`
  - `https://your-production-domain.vercel.app/reset-password`
  - `https://your-production-domain.vercel.app/login`

### Avoiding "email rate limit exceeded"
Supabase's default built-in email sender is capped at roughly **2 emails per hour** across the project:
- **For local development/testing:** In **Authentication → Providers → Email**, toggle **Confirm email** OFF so signups sign in immediately without consuming the email quota.
- **For production:** Configure a **Custom SMTP** provider (e.g., Resend, Brevo, or SendGrid) under **Project Settings → Authentication → SMTP Settings**, then tune **Authentication → Rate Limits**.

### Post-Login Email Verification Code (2FA OTP)
After password sign-in, StudentVerse X sends a one-time numeric code via Supabase Email OTP (`signInWithOtp` / `verifyOtp`).
- In **Supabase Dashboard → Authentication → Email Templates → Magic Link**, ensure the template includes `{{ .Token }}` (e.g., `Your verification code is: <strong>{{ .Token }}</strong>`) so users receive the numeric code in their inbox.

## 4. Configure Environment Files
- Copy `client/.env.example` to `client/.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Copy `server/.env.example` to `server/.env` and fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and optionally `GEMINI_API_KEY` or `OPENAI_API_KEY` for the AI Study Assistant.
