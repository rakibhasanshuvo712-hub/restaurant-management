# Rosona Bhoj (রসনা ভোজ) — Restaurant Management Web App

A bilingual (**Bengali / English**), day/night-mode restaurant management web application built for small Bangladeshi restaurants.

- **Live Demo:** https://restaurant-management-seven-sandy.vercel.app
- **Repository:** https://github.com/rakibhasanshuvo712-hub/restaurant-management

---

## Stack
- **Framework:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Database:** PostgreSQL (Supabase free tier) with **Prisma ORM 6**
- **Auth & Security:** DB-backed sessions (SHA-256 hashed tokens in `httpOnly`, `sameSite=lax`, `secure` cookies), `bcryptjs` password hashing, login & reset rate limiting, Zod validation, server-side RBAC on every route, security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)
- **Email:** Resend API (password reset flow)
- **Motion:** GSAP + ScrollTrigger + Lenis + lightweight CSS keyframes (respects `prefers-reduced-motion`)
- **Icons:** `lucide-react`

---

## Roles (Enforced on Server)
| Role | Capabilities |
| --- | --- |
| **Admin (Owner)** | Full access: manage any user (add/ban/delete), tables, menu & prices, settings, audit visibility |
| **Manager** | Add/ban **Staff** only (never Admin, never delete users), edit tables & menu/prices |
| **Staff** | View tables & menu, update table status only (no price edits, no user management, no settings) |

---

## Build Phases
- [x] **Phase 1 (Live):** Project setup, PostgreSQL schema & seed, login/logout/forgot/reset (Resend), 3 server-enforced roles, Bengali/English toggle (`০-৯` & `৳` formatting), Day/Night theme, Tables CRUD, Menu & Categories CRUD, Users management, Restaurant settings, heritage *alpona* & kitchen-pass animations.
- [ ] **Phase 2:** Orders flow (`new → cooking → ready → served → billed`), Kitchen Display Screen, Bill & Receipt print/PDF.
- [ ] **Phase 3:** Expense & sales ledger, manual sales, daily/weekly/monthly profit + charts, role-specific dashboard.
- [ ] **Phase 4:** Inventory, reports, due (*baki*) list, audit log page, backup/restore & CSV export, final polish.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values (never commit `.env`):
   ```env
   DATABASE_URL=""
   DIRECT_URL=""
   APP_URL="http://localhost:3000"
   RESEND_API_KEY=""
   RESEND_FROM="onboarding@resend.dev"
   ```

3. **Generate Prisma client, push schema, and seed starter data:**
   ```bash
   npx prisma generate
   npx prisma db push
   npx tsx prisma/seed.ts
   ```

4. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

### Demo Seed Accounts
`prisma/seed.ts` creates starter **Admin**, **Manager**, and **Staff** accounts (`admin@rosona.local`, `manager@rosona.local`, `staff@rosona.local`). Check `prisma/seed.ts` for the initial passwords and **change them immediately after your first login**.

---

## Verification Commands
```bash
npm run lint
npx tsc --noEmit
npm run build
```

---

## Deployment (Vercel)
Add the same environment variables (`DATABASE_URL`, `DIRECT_URL`, `APP_URL`, `RESEND_API_KEY`, `RESEND_FROM`) under **Vercel → Project Settings → Environment Variables**, then deploy (`prisma generate && next build` runs automatically via `package.json`).
