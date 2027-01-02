# PROJECT_NOTES.md — Rosona Bhoj (রসনা ভোজ)

## Design Direction
- **Reference mix:** Warm heritage print menu (editorial cream paper + hairline rules) + Swiss utilitarian POS (tabular numerals, high-contrast status bands) + contemporary Dhaka café signage (banana-leaf green & terracotta clay).
- **Palette (Day Mode):**
  - Background `#FBF7F0`, Surface `#FFFFFF`, Surface-2 `#F2EAE0`, Border `#E0D5C5`
  - Primary `#1C4532` (deep banana-leaf green), Secondary `#315A45`
  - Accent `#C45A2D` (terracotta clay, used sparingly for prices/highlights)
  - Text `#1F2421`, Muted `#5C615D` (WCAG AA compliant >5.5:1)
  - Status: Success `#236B43`, Warning `#9A5B0C`, Danger `#A82D26`
- **Palette (Night Mode — designed separately, no pure black, no neon):**
  - Background `#171A18`, Surface `#202421`, Surface-2 `#282E2A`, Border `#363E38`
  - Primary `#4E9470`, Accent `#E07A4F`
  - Text `#F2EDE4`, Muted `#A8AEA9` (WCAG AA compliant >6.5:1)
- **Typography:**
  - Display: `Fraunces` (Latin) + `Noto Serif Bengali` (Bengali)
  - Body / UI: `Plus Jakarta Sans` (Latin) + `Hind Siliguri` (Bengali)
  - Tabular numerals enabled for prices, counts, dates, and table numbers.
- **Visual Signature:** Double-hairline menu ticket frame (`.ticket-frame`, `.ticket-card`) and custom single-stroke steaming *handi* SVG (`BrandMark`).
- **Animation Metaphor:** Rising steam & warm kitchen ticket sliding onto the pass rail (`gsap` + `ScrollTrigger` + `lenis` on the login/landing showcase; CSS transitions on working POS screens; respects `prefers-reduced-motion`).
- **Icons:** `lucide-react` exclusively (stroke width `1.75`).

## Key Architectural Decisions
- **Multi-restaurant ready:** Every tenant-scoped model includes `restaurantId`.
- **Sessions:** DB-backed `Session` table with SHA-256 hashed tokens in `httpOnly`, `sameSite=lax`, `secure` (prod) cookies so banning or deleting a user invalidates access immediately.
- **Soft deletes:** `User.deletedAt`, `MenuItem.isDeleted`, and `DiningTable.isDeleted` keep historical bills/orders intact.
- **i18n:** Strict `bn` / `en` dictionaries in `src/lib/i18n/` with Bengali numerals (`০-৯`) and `৳` formatting.
- **Secrets:** `RESEND_API_KEY` stored only in `.env` (gitignored). `.env.example` holds empty placeholders only.

## Build Phases
- [x] **Phase 1:** Project setup, Prisma PostgreSQL schema, seed script, login/logout/forgot/reset (Resend), 3 server-enforced roles, `bn`/`en` toggle, day/night mode, Tables CRUD, Menu & Categories CRUD, Users management, Restaurant settings.
- [x] **Multi-Tenant, Super Admin & Subscriptions:** Added `SUPER_ADMIN`, `RestaurantRequest`, `Subscription`, `PaymentRequest`, mobile+password login, `/join`, `/billing` (manual bKash `01319-124986`), `/change-password`, `/super-admin`, Admin password reset, immediate lock/expiry/ban enforcement on every request. Migrated live to Supabase (`multi_tenant_super_admin_subscriptions`).
- [x] **Profit & Loss Ledger (`/ledger`):** Manual daily expenses & sales, auto-sums, History & Log tab, CSV export, Admin-only dashboard graphs.
- [ ] **Next:** Orders flow (`new -> cooking -> ready -> served -> billed`), Kitchen Display Screen, Bill & Receipt print/PDF, Inventory, Reports, Due list, Backup/Restore.

## Verified QA Suite
- All **8/8** multi-tenant / Super Admin / billing end-to-end checks passed against live Supabase PostgreSQL (`npm run lint`, `npx tsc --noEmit`, `npm run build` all 0 errors, 33 routes).
- **Important:** Set `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, and `SUPER_ADMIN_NAME` in local `.env` and Vercel Environment Variables, then run `npx tsx prisma/seed.ts` once to create your real Super Admin account.

## Pending Setup / Known Items
- **Supabase PostgreSQL project created & seeded:** `restaurant-management` (ref: `rczwwdfqxfaptnndrcmq`, region: `ap-southeast-1`, status: `ACTIVE_HEALTHY`).
  - Migration `phase1_init_schema` applied (8 tables, enums, indexes, foreign keys).
  - Seeded: 1 restaurant, 3 users (`ADMIN`/`MANAGER`/`STAFF` with bcrypt hashes), 3 categories, 8 menu items, 8 dining tables.
- Copy `DATABASE_URL` (transaction pooler, port `6543`, `?pgbouncer=true`) and `DIRECT_URL` (direct/session, port `5432`) from Supabase Dashboard → **Connect → Prisma** into local `.env` and Vercel Project Settings → Environment Variables, then redeploy.
- Resend API key was configured in `.env`; user should rotate it in Resend dashboard since it was shared in chat.
- Rotate demo user passwords immediately after first login.
