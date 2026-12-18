# Production Deployment Guide — StudentVerse X

Follow this checklist in order before publishing StudentVerse X to production.

---

## 1. Supabase Production Setup
1. **Run all SQL migrations** in your Supabase **SQL Editor** (in order):
   - [`database/migrations/001_initial_schema.sql`](../database/migrations/001_initial_schema.sql)
   - [`database/migrations/002_storage_buckets.sql`](../database/migrations/002_storage_buckets.sql)
   - [`database/migrations/003_contact_messages.sql`](../database/migrations/003_contact_messages.sql)
   *(Or run [`database/schema.sql`](../database/schema.sql) once for an idempotent full setup.)*
2. **Verify Storage buckets & RLS:**
   - `note-documents` (`public: false`, 10 MB limit, owner-folder RLS)
   - `avatars` (`public: true`, 5 MB limit, owner-folder write/delete RLS)
3. **Configure Authentication URLs** (**Authentication → URL Configuration**):
   - **Site URL:** `https://your-production-domain.vercel.app`
   - **Redirect URLs:**
     - `https://your-production-domain.vercel.app/login`
     - `https://your-production-domain.vercel.app/reset-password`
     - `http://localhost:5173/login` *(keep for local dev if needed)*
     - `http://localhost:5173/reset-password`
4. **Configure Custom SMTP & Login Verification Code Template:**
   - Enable Custom SMTP under **Project Settings → Authentication → SMTP Settings** (e.g., Resend, Brevo, SendGrid, Postmark) so signup confirmations, password resets, and login verification codes do not hit Supabase's 2 emails/hour default mailer cap.
   - In **Authentication → Email Templates → Magic Link**, make sure `{{ .Token }}` is included in the email body so users receive the numeric login verification code.

---

## 2. Backend Deployment (`server/`)
Deploy `server/` to **Render** (via [`server/render.yaml`](../server/render.yaml)), **Railway**, **Fly.io**, or **Google Cloud Run** (via [`server/Dockerfile`](../server/Dockerfile)):
- **Start command:** `npm start` (`node server.js`)
- **Health check endpoint:** `GET /api/health`
- **Required environment variables:**
  - `NODE_ENV=production`
  - `PORT=5000` *(or platform-injected `PORT`)*
  - `CLIENT_URL=https://your-production-domain.vercel.app` *(comma-separated if multiple origins)*
  - `SUPABASE_URL=https://your-project-id.supabase.co`
  - `SUPABASE_ANON_KEY=your-supabase-anon-key`
  - `AI_PROVIDER=gemini` *(or `openai`)*
  - `GEMINI_MODEL=gemini-3.5-flash-lite`
  - `GEMINI_API_KEY=...` *(keep strictly server-side; never expose in `client/`)*

---

## 3. Frontend Deployment (`client/` on Vercel)
1. Import the repository into [Vercel](https://vercel.com) and set **Root Directory** to `client`.
2. **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. **Environment variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL=https://your-project-id.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=your-supabase-anon-key`
   - `VITE_API_BASE_URL=https://your-backend-api-domain` *(from Step 2, no trailing slash)*
   - `VITE_SUPPORT_EMAIL=your-support-email@example.com` *(optional)*
4. [`client/vercel.json`](../client/vercel.json) configures SPA client-side route rewrites (`/(.*) -> /index.html`) and security headers (`X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`).

---

## 4. Post-Deployment Smoke Checks
1. Open your Vercel URL and confirm `/`, `/login`, `/register`, `/contact`, and `/app/dashboard` (redirects to `/login` when logged out) load cleanly.
2. Call `https://your-backend-api-domain/api/health` and `/api/ai/status` to confirm `ok: true` and `configured: true`.
3. Confirm `CLIENT_URL` on the backend matches your exact Vercel origin (including `https://`, no trailing slash).
4. Submit a test message on `/contact` and confirm it appears in **Supabase Dashboard → Table Editor → `contact_messages`**.
