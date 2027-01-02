# Project Handoff — `sovisal_wedding` Migration

**Date**: 2027-01-02  
**Status**: Discovery & Planning Complete — Ready to begin **Phase 0 & Phase 1** (no application code has been modified or converted yet).

---

## 1. Current Repository State

All original source files remain untouched in the repository root:
- **Public Invitation**: `index.html`, `css/wedding.css`, `js/wedding.js`, `content/khmer.js`, `content/english.js`
- **Guest Camera Booth**: `camera.html`
- **Admin Dashboard**: `dashboard.html`, `guests.csv`
- **Backend & DB**: `worker.js`, `0001_dashboard.sql`, `0002_guest_management.sql`
- **Assets**: `assets/` (Khmer fonts, SVGs, pre-wedding photos), `ASSET-MANIFEST.md`

Planning & specification documents created:
- `skill.md` — Full inventory of all existing features, API contracts, schemas, and migration guardrails.
- `plan.md` — Phased migration strategy (ReactJS + FastAPI + PostgreSQL + PostgREST) updated with priority order and `theapka.com` feature benchmarks.
- `handoff.md` — This handoff document.

---

## 2. Agreed Target Architecture & Priorities

- **Target Stack (First MVP)**:
  - **Frontend**: ReactJS (Vite + TypeScript)
  - **Backend**: FastAPI (Python, Uvicorn + asyncpg + PyJWT + httpx)
  - **Database & REST**: PostgreSQL 16 + PostgREST

- **Execution Priority Order**:
  1. **Primary Focus**: **Admin Control Panel / Dashboard (`/dashboard`)**
     - Preserve 100% of `dashboard.html` (auth, stats, guest CRUD, 8-char invite codes, lazy QR codes, CSV import, search/filter/sort, private wishes, photo records).
     - Add TheapKa-inspired features:
       - `invite_status` (`invited` / `not_invited`) toggle & duplicate-guest-name guard
       - Extended guest fields (`phone`, `occupation`, `address`, `notes`, `guest_group` tags) + Excel/CSV export
       - **Gifts / *Chong Dai* Ledger** (KHR & USD totals, `Cash` / `KHQR` payment method, analytics charts, guest search / QR lookup)
       - **Schedule Editor** (ceremony timeline CRUD + Khmer wedding presets)
       - **Event Settings** (couple/parent names, date/time, venue, Maps URL, visibility, cover & USD/KHR KHQR images)
  2. **Secondary Primary Focus**: **Public Bilingual Wedding Invitation (`/`)**
     - Preserve 100% of `index.html` (theatre curtain, Khmer/English i18n, `?code=` personalized greeting, gold-dust canvas & butterflies, timezone-aware countdown, 11-photo gallery + `<dialog>` lightbox, timeline, venue map, private wishes).
     - Add **Add to Calendar** button and DB-backed `schedule_items` / `event_settings`.
  3. **Deferred Phase**: **Guest Story Booth (`/camera`) & Telegram Bot Upload (`/upload`)**
     - Do not prioritize Telegram/camera work until the Admin Dashboard and Public Invitation are built.

---

## 3. Critical Technical & Security Notes

1. **Auth & PostgREST Integration**:
   - FastAPI `POST /api/admin/login` verifies `ADMIN_PASSWORD` (constant-time `hmac.compare_digest`) and mints an 8-hour HS256 JWT (`role: "wedding_admin"`) signed with `PGRST_JWT_SECRET` so the same token authenticates both FastAPI and PostgREST.
   - `web_anon` must **never** have `SELECT` on `guests` or `wishes`. Public wish lookup/upsert by 8-char `invite_code` must go through FastAPI (`/api/wishes`) or `SECURITY DEFINER` Postgres RPCs.
2. **Invite Code Format**:
   - 8 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (32-char alphabet, no `I`, `O`, `0`, `1`), generated in FastAPI (`secrets.choice`) with collision retry.
3. **Cultural & Visual Fidelity**:
   - Preserve CSS palette (`#581F2A`, `#39191D`, `#63372F`, `#C4A16A`, `#DCC49A`, `#F3E8D6`, `#271B19`), local Khmer fonts (`Khmer OS Siemreap`, `Khmer OS Muol Light`), kbach SVGs, and `prefers-reduced-motion` support.

---

## 4. Immediate Next Steps for the Next Session

1. **Phase 0 — Scaffold Monorepo & Local Dev Stack**:
   - Create `docker-compose.yml` (`postgres:16-alpine`, `postgrest/postgrest`, reverse proxy/ports) and `.env.example`.
   - Create `db/migrations/`, `backend/` (FastAPI Python app), and `frontend/` (Vite React + TS). Keep legacy static files intact until cutover.
2. **Phase 1 — PostgreSQL Schema, Roles & PostgREST**:
   - Author SQL migrations for `event_settings`, `guests`, `wishes`, `gifts`, `schedule_items`, `photos`, `api_rate_limits`.
   - Configure `web_anon`, `wedding_admin`, RLS policies, `api.dashboard_stats`, `api.admin_wishes`, and wish RPCs.
3. **Phase 2 — FastAPI (Python) Backend**:
   - Implement health check, admin login + JWT minting, rate limiting, guest creation + CSV bulk import, and public wish endpoints.
4. **Phase 3 & 4A — React Frontend & Admin Control Panel**:
   - Set up Vite + React Router (`/`, `/dashboard`, `/camera` placeholder), `AdminAuthContext`, PostgREST + FastAPI API client, and build the Admin Control Panel tabs first.
