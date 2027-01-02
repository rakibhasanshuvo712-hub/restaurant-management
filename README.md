# Rosona Bhoj (রসনা ভোজ) — Multi-Tenant Restaurant Management System

A bilingual (**Bengali / English**), day/night-mode **multi-tenant SaaS** restaurant management web application with a **Super Admin panel**, manual **30-day bKash subscription billing**, **Profit & Loss ledger**, and **server-enforced RBAC**.

- **Live Production URL:** https://restaurant-management-seven-sandy.vercel.app
- **Repository:** https://github.com/rakibhasanshuvo712-hub/restaurant-management

---

## Roles & Isolation (Enforced on Server)
| Level | Role | Access |
| --- | --- | --- |
| **Platform Owner** | `SUPER_ADMIN` | Created via `.env` seed only. Controls all restaurants via `/super-admin`: approve/reject join requests, accept/reject bKash payments, lock/unlock, ban/unban owner, reset owner password, extend +30 days, change plan, expired list, audit log. |
| **Restaurant Owner** | `ADMIN` | Isolated to their own restaurant. Full access to tables, menu & prices, Profit & Loss ledger + Admin graphs, users (add/ban/reset password/delete Manager & Staff), settings, and billing (`/billing`). |
| **Manager** | `MANAGER` | Menu & prices, tables, Profit & Loss ledger (manual expenses & sales + history), add/ban Staff (never Admin, never delete users). |
| **Staff** | `STAFF` | Tables & menu view, table status updates. **Blocked on server** from Profit & Loss (`403`), users, settings, and other restaurants' data. |

---

## How Onboarding & Monthly Billing Work
1. **New restaurant joins (`/join`):** Owner submits name, restaurant name, mobile, address, and plan (`BASIC` `৳999`, `STANDARD` `৳1,499`, `PRO` `৳2,499`). Request stays **`PENDING`** — owner cannot log in yet.
2. **Super Admin approves (`/super-admin`):** Creates the restaurant + Restaurant `ADMIN` user + 30-day subscription, and displays a **one-time temporary password**. Owner must change it on first login (`/change-password`).
3. **Monthly manual bKash renewal (`/billing`):**
   - Payment number: **`01319-124986`** (also support call number).
   - 7 days before expiry, Restaurant Admin sees a warning banner.
   - After 30 days (or manual **Lock**), work APIs return `402`/`423` immediately (even for already-logged-in users) and users are redirected to `/billing`. **No data is ever deleted.**
   - Submitting a bKash Transaction ID creates a **`PENDING`** payment request — **never unlocks automatically**.
   - Once Super Admin verifies the bKash payment and presses **Accept**, the restaurant unlocks and **30 days are added**.

---

## Tech Stack & Security
- **Framework:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Database:** PostgreSQL (Supabase free tier, region `ap-southeast-1`) + **Prisma ORM 6**
- **Hosting:** Vercel (`regions: ["sin1"]` in `vercel.json` for low latency to Supabase)
- **Security:** `bcryptjs` (cost 12) password hashing, DB-backed SHA-256 session tokens in `httpOnly`/`sameSite=lax`/`secure` cookies, login & join rate limiting, Zod validation, strict multi-tenant `restaurantId` scoping, HSTS + CSP + `X-Frame-Options: DENY` + `X-Content-Type-Options: nosniff`.
- **Email:** Resend API (`RESEND_API_KEY` in `.env` only).

---

## Deploy Steps (From Scratch)
1. **Create a free PostgreSQL database** (Supabase or Neon) and copy `DATABASE_URL` (pooler) and `DIRECT_URL` (direct/session).
2. **Configure environment variables** (copy `.env.example` → `.env`, never commit `.env`):
   ```env
   DATABASE_URL=""
   DIRECT_URL=""
   APP_URL="http://localhost:3000"
   SUPER_ADMIN_NAME="Software Owner"
   SUPER_ADMIN_EMAIL=""
   SUPER_ADMIN_PASSWORD=""
   RESEND_API_KEY=""
   RESEND_FROM="onboarding@resend.dev"
   ```
3. **Install, generate Prisma client, push schema, and seed:**
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
   *(The seed script creates your `SUPER_ADMIN` from `.env` and a sample restaurant with demo accounts `admin@rosona.local` / `manager@rosona.local` / `staff@rosona.local`.)*
4. **Verify locally:**
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```
5. **Deploy to Vercel:**
   - Add the same environment variables in **Vercel → Settings → Environment Variables**.
   - Deploy (`vercel --prod`). `package.json` runs `prisma generate && next build` automatically.

---

## Verified End-to-End QA (8 / 8 Passed)
Tested against the live local production server + Supabase PostgreSQL database (temporary test rows automatically cleaned up):
1. Join request stays `PENDING`; owner cannot log in before Accept (`401`).
2. After Accept, owner logs in with mobile + temp password, is forced to change password, and adds Manager & Staff with passwords.
3. Staff is blocked from Profit & Loss (`403`) and sees only their own restaurant's data.
4. Super Admin locks restaurant → already-logged-in owner & staff are blocked immediately (`423`).
5. Expired restaurant appears in the **Expired** tab, blocked from work APIs (`402`), while `/api/billing` stays accessible.
6. Submitting a bKash TrxID stays `PENDING` and does **not** unlock automatically (`402`).
7. After Super Admin presses **Accept**, restaurant unlocks and **+30 days** are added.
8. Super Admin bans an owner → owner cannot log in (`403`).
