# Migration Plan: Plain HTML/CSS/JS + Cloudflare Worker → ReactJS + FastAPI (Python) + PostgREST

This document defines the phased strategy and step-by-step procedure to migrate `sovisal_wedding` from static HTML/CSS/JS + Cloudflare Worker/D1 to a **ReactJS** frontend, **FastAPI (Python)** backend service (for the first MVP), and **PostgreSQL + PostgREST** data layer—while preserving **100% of existing features**.

> **Current Priority Order**:
> 1. **Primary Focus**: Admin Control Panel / Dashboard (guest management, invite status & RSVP tracking, groups/categories, Excel/CSV import & export, QR codes, private wishes, and optional Cambodian wedding gift / *Chong Dai* tracking inspired by `theapka.com`).
> 2. **Secondary Primary Focus**: Public Bilingual Wedding Invitation (curtain, Khmer/English i18n, personalized `?code=` greeting, RSVP/wishes, countdown, gallery, schedule/timeline, venue map, KHQR/gift section if desired).
> 3. **Deferred / Later Phase**: Guest Story Booth (`camera.html`) & Telegram Bot photo upload pipeline.

---

## 1. Target Architecture Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                    ReactJS Frontend (Vite)                  │
│  Routes:  / (Invitation)   /camera (Booth)   /dashboard     │
└───────────────┬─────────────────────────────┬───────────────┘
                │                             │
      Public/Auth REST (CRUD, lists)    Custom Logic & Uploads
                │                             │
                ▼                             ▼
┌───────────────────────────┐   ┌─────────────────────────────┐
│         PostgREST         │   │   FastAPI Backend (Python)  │
│  - Admin Guests CRUD      │   │  - POST /api/admin/login    │
│  - Admin Wishes & Photos  │   │    (issues PostgREST JWTs)  │
│  - Dashboard Stats View   │   │  - Rate Limiting            │
│  - Public Wish RPCs       │   │  - POST /upload (Telegram)  │
│    (SECURITY DEFINER)     │   │  - POST /api/admin/guests/  │
└─────────────┬─────────────┘   │    import (CSV + code gen)  │
              │                 └──────────────┬──────────────┘
              │                                │
              └──────────────┬─────────────────┘
                             ▼
                ┌─────────────────────────┐
                │     PostgreSQL 16       │
                │  Tables, RLS, RPCs,     │
                │  Indexes, Constraints   │
                └─────────────────────────┘
```

### Why Split Between PostgREST and FastAPI?
- **PostgREST** handles standard table/view queries, pagination, sorting, filtering (`invite_status`, search), and `PATCH` updates (e.g., toggling `invite_status`) directly against PostgreSQL using JWT + Row-Level Security (RLS).
- **FastAPI (Python)** handles what PostgREST should not do directly (and gives fast MVP iteration):
  1. **Admin Login & JWT Minting**: Verifies `ADMIN_PASSWORD` (`hmac.compare_digest`) and signs an 8-hour HS256 JWT (`PyJWT`) with `role: "wedding_admin"` using the shared `PGRST_JWT_SECRET`, so the same token authenticates both FastAPI and PostgREST.
  2. **Rate Limiting**: Enforces per-IP rate limits (`120 / 10m` for public wishes, `8 / 15m` for admin login) using `api_rate_limits` in Postgres.
  3. **Multipart Photo Upload (`POST /upload`)**: Validates `<= 20 MB` JPEG/PNG/WebP uploads, deduplicates by `photo_id`, tracks `pending`/`sent`/`failed` in `photos`, and forwards via `httpx` to `https://api.telegram.org/bot<TOKEN>/sendPhoto` (deferred phase).
  4. **Guest Creation & CSV Bulk Import**: Generates cryptographically random 8-character `invite_code`s (`secrets.choice`) with collision retry and idempotent `source_key = legacy:<id>` imports.
  5. **Public Wish Access (`GET/POST /api/wishes`)**: Either handled in FastAPI or via `SECURITY DEFINER` Postgres RPCs exposed by PostgREST, ensuring anonymous callers can only look up/upsert a single wish if they possess a valid 8-char `invite_code`.

---

## 2. Proposed Monorepo Structure

```text
sovisal_wedding/
├── docker-compose.yml          # Postgres 16 + PostgREST + FastAPI + Frontend dev
├── db/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql
│   │   ├── 0002_rls_and_roles.sql
│   │   └── 0003_public_wish_rpcs.sql
│   └── seed/
│       └── guests.csv
├── backend/                    # FastAPI (Python) service
│   ├── pyproject.toml          # or requirements.txt
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── auth.py             # Login, hmac.compare_digest, PyJWT minting/verify
│       ├── rate_limit.py
│       ├── db.py               # asyncpg pool
│       └── routers/
│           ├── health.py
│           ├── wishes.py
│           ├── guests.py       # Create & bulk CSV import with invite_code gen
│           └── upload.py       # Multipart + Telegram sendPhoto (deferred)
└── frontend/                   # React + TypeScript + Vite
    ├── package.json
    ├── public/assets/          # Migrated fonts, SVGs, pre-wedding photos
    └── src/
        ├── App.tsx             # Routes: /, /camera, /dashboard
        ├── config/wedding.ts
        ├── i18n/               # khmer.ts, english.ts, LanguageContext.tsx
        ├── styles/wedding.css  # Preserved design tokens & Khmer font rules
        ├── features/
        │   ├── invitation/     # Curtain, Nav, Hero, Countdown, Gallery, Timeline, Venue, Wishes, Atmosphere
        │   ├── camera/         # CameraView, StyleOverlay, ZoomChips, FocusRing, SessionGallery (IndexedDB)
        │   └── dashboard/      # Login, Stats, GuestTable, QRCell, CsvImport, WishesTab, PhotosTab
        └── lib/
            ├── api.ts          # Typed client for FastAPI + PostgREST
            └── idbGallery.ts   # IndexedDB wrapper for wedding-story-booth
```

---

## 3. Phased Migration Procedure

### Phase 0: Environment & Local Stack Setup
1. Create `docker-compose.yml` with:
   - `postgres:16-alpine` (initialized with `db/migrations/*.sql`).
   - `postgrest/postgrest` configured with `PGRST_DB_URI`, `PGRST_DB_SCHEMAS=api,public`, `PGRST_DB_ANON_ROLE=web_anon`, `PGRST_JWT_SECRET`.
   - Reverse proxy (Nginx/Caddy or Vite dev proxy) routing `/api/*` and `/upload` to FastAPI, `/rest/*` to PostgREST, and `/*` to React.
2. Define `.env.example` with `DATABASE_URL`, `PGRST_JWT_SECRET`, `ADMIN_PASSWORD`, `BOT_TOKEN`, `CHAT_ID`, `CORS_ORIGIN`.

### Phase 1: PostgreSQL Schema, Roles & PostgREST Setup
1. **Translate SQLite DDL (`0001_dashboard.sql`, `0002_guest_management.sql`) to PostgreSQL**:
   - `event_settings` *(single-event config replacing hardcoded `weddingConfig`)*: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `groom_name_en TEXT`, `groom_name_km TEXT`, `bride_name_en TEXT`, `bride_name_km TEXT`, `groom_father TEXT`, `groom_mother TEXT`, `bride_father TEXT`, `bride_mother TEXT`, `venue_name TEXT`, `address TEXT`, `google_maps_url TEXT`, `ceremony_at TIMESTAMPTZ`, `timezone TEXT DEFAULT 'Asia/Phnom_Penh'`, `visibility TEXT DEFAULT 'public' CHECK (visibility IN ('public', 'private'))`, `disallow_duplicate_guest_names BOOLEAN DEFAULT true`, `cover_image_url TEXT`, `khqr_usd_url TEXT`, `khqr_khr_url TEXT`.
   - `guests`: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160)`, `invite_code CHAR(8) NOT NULL UNIQUE`, `invite_status TEXT NOT NULL DEFAULT 'not_invited' CHECK (invite_status IN ('invited', 'not_invited'))`, `guest_group TEXT` (tag/category e.g., Bride's Guests / Groom's Guests / Friends / VIP), `phone TEXT`, `occupation TEXT`, `address TEXT`, `notes TEXT`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `source_key TEXT UNIQUE`.
   - `wishes`: `guest_id UUID PRIMARY KEY REFERENCES guests(id) ON DELETE CASCADE`, `message TEXT NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 2000)`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
   - `gifts` *(TheapKa-inspired Chong Dai ledger)*: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `guest_id UUID REFERENCES guests(id) ON DELETE SET NULL`, `contributor_name TEXT NOT NULL`, `amount_khr BIGINT NOT NULL DEFAULT 0`, `amount_usd NUMERIC(12,2) NOT NULL DEFAULT 0`, `payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'khqr'))`, `recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
   - `schedule_items` *(DB-backed ceremony schedule)*: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `event_date DATE NOT NULL`, `event_time TEXT NOT NULL`, `title_km TEXT NOT NULL`, `title_en TEXT NOT NULL`, `description_km TEXT`, `description_en TEXT`, `sort_order INTEGER NOT NULL DEFAULT 0`.
   - `photos`: `photo_id TEXT PRIMARY KEY`, `captured_at TIMESTAMPTZ NOT NULL`, `style TEXT NOT NULL`, `orientation TEXT NOT NULL CHECK (orientation IN ('portrait', 'landscape'))`, `telegram_status TEXT NOT NULL CHECK (telegram_status IN ('pending', 'sent', 'failed'))`, `telegram_message_id BIGINT`, `guest_id UUID REFERENCES guests(id) ON DELETE SET NULL`.
   - `api_rate_limits`: `key_hash TEXT PRIMARY KEY`, `window_started BIGINT NOT NULL`, `request_count INTEGER NOT NULL`.
   - Recreate indexes (`wishes_updated_at_idx`, `photos_captured_at_idx`, `photos_guest_id_idx`, plus `gifts_recorded_at_idx` and `gifts_guest_id_idx`).
2. **Create PostgREST Views & Roles**:
   - Roles: `web_anon` (unauthenticated), `wedding_admin` (authenticated via JWT), `authenticator` (PostgREST connection role).
   - Enable RLS on `event_settings`, `guests`, `wishes`, `gifts`, `schedule_items`, `photos`. Grant `wedding_admin` full `SELECT/INSERT/UPDATE/DELETE` on `event_settings`, `guests`, `gifts`, `schedule_items`, and `SELECT` on `wishes` & `photos`. Allow `web_anon` `SELECT` on `schedule_items` and public fields of `event_settings`.
   - Create views for PostgREST:
     - `api.dashboard_stats` (`total_guests`, `invited_guests`, `total_wishes`, `total_photos`, `total_gift_khr`, `total_gift_usd`, `gifted_guest_count`, `cash_count`, `khqr_count`).
     - `api.admin_wishes` (joins `wishes` + `guests` for `guest_name`, `message`, `updated_at`).
   - Create `SECURITY DEFINER` RPCs (or keep in FastAPI) for `get_wish_by_code(code TEXT)` and `upsert_wish_by_code(code TEXT, msg TEXT)` so `web_anon` never has `SELECT` on `guests`.

### Phase 2: FastAPI Backend Service (Python MVP)
1. **Scaffold App**: `fastapi`, `uvicorn[standard]`, `asyncpg`, `pydantic-settings`, `pyjwt`, `httpx`, `python-multipart`.
2. **Implement Endpoints**:
   - `GET /` -> `200 { "status": "ok" }`
   - `POST /api/admin/login` -> Rate-limit (`8 / 15m`), verify `ADMIN_PASSWORD` with `hmac.compare_digest`, mint 8-hour HS256 JWT (`role: "wedding_admin"`, `exp`), return `{ token }`.
   - `POST /api/admin/guests` & `POST /api/admin/guests/import` -> Require valid `wedding_admin` JWT; generate 8-char `invite_code` from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` via `secrets.choice` with 5-attempt collision retry; batch-import up to 500 guests with `ON CONFLICT (source_key) DO NOTHING`.
   - `GET /api/wishes` & `POST /api/wishes` -> Rate-limit (`120 / 10m`), validate 8-char code & 1–2000 char message, query/upsert `wishes`.
   - `POST /upload` *(Deferred Phase)* -> Parse `UploadFile` (`photo`, `photoId`, `timestamp`, `style`, `orientation`), validate `<= 20 MB` and `image/jpeg|png|webp`, check `photos` for existing `sent` record (idempotent duplicate return), upsert `pending`, POST multipart via `httpx` to Telegram `sendPhoto`, update `sent` + `telegram_message_id` or `failed`.
3. **Note**: Admin `GET/PATCH/DELETE` for guests, gifts, schedule items, event settings, wishes list, photos list, and dashboard stats are served directly by **PostgREST** (with `wedding_admin` JWT).

### Phase 3: ReactJS Frontend Foundation
1. **Initialize Vite + React + TypeScript**:
   - Install `react-router-dom`, `lucide-react`, `qrcode.react`.
   - Copy `assets/` (fonts, SVGs, pre-wedding photos) into `frontend/public/assets/`.
   - Port `css/wedding.css` tokens, `@font-face` rules, and `html[lang="km"]` typography rules.
   - Preserve Google Fonts links in `index.html`.
2. **Create `LanguageContext`**:
   - Port `content/khmer.js` and `content/english.js` to typed TypeScript modules (`khmer.ts`, `english.ts`).
   - Persist `wedding-language` in `localStorage` (default `'km'`), sync `document.documentElement.lang` and `document.body.classList.toggle('language-km')`, and update `document.title` + meta tags.

### Phase 4: Feature-by-Feature React Migration (Priority Order)

#### 4A. Primary Focus — Admin Control Panel / Dashboard (`/dashboard`)
- **Existing V1 Parity**:
  - `AdminAuthContext`: `sessionStorage` (`wedding-dashboard-token`), auto-logout on `401`.
  - `StatsBar`: Queries PostgREST `dashboard_stats` view (Total Guests, Invited Guests, Total Wishes, Gift Totals KHR/USD).
  - `GuestsTab`: Add/Edit form -> FastAPI `POST /api/admin/guests` (random 8-char code gen) & PostgREST `PATCH /guests?id=eq.<uuid>`; Delete -> PostgREST `DELETE /guests?id=eq.<uuid>`; client-side search, filter, sort + lazy `QRCodeSVG` (`IntersectionObserver`); per-guest actions (Copy link, Preview invitation, View QR, Record Gift, Edit, Delete).
  - `CsvImportButton`: Client-side RFC-4180 parser for `guests.csv`, 500-row batches to FastAPI `POST /api/admin/guests/import`.
  - `WishesTab` & `PhotosTab`: Query PostgREST `admin_wishes` and `photos` ordered descending, with manual refresh.
- **TheapKa-Inspired Dashboard Tabs & Features (observed on `https://theapka.com/`)**:
  - **Overview (`Home`)**: Summary cards for Groom/Bride names, Total Guests, Event Date/Time, and Recent Gifts count, plus quick link to the live invitation.
  - **Guests (`ភ្ញៀវកិត្តិយស`)**:
    - Extended guest fields: `name` (required), `phone`, `occupation`, `address`, `notes`, `guest_group` (tag selector + tag management), and optional duplicate-name guard.
    - Wire up `invite_status` (`invited` / `not_invited`) toggle via PostgREST `PATCH`, bulk selection, tag filter, Excel/CSV import & export, and QR scanner/lookup.
  - **Gifts / *Chong Dai* (`ចំណងដៃ`)**:
    - Summary analytics: Total Finance (KHR & USD), Guest Stats (total vs. gifted % progress), Guest Status chart (Gifted vs. Not Yet Gifted), and Payment Methods chart (`Cash` vs. `KHQR`).
    - Gift ledger table with search, export, and **Add Gift** modal (searchable guest combobox or QR scan by `invite_code`, amount in KHR/USD, payment method, timestamp, Edit/Delete).
  - **Schedule (`កាលវិភាគ`)**:
    - CRUD for ceremony schedule slots (date, time, Khmer/English description) with one-click traditional Khmer wedding ceremony presets (9 stages from 7:00 AM gathering to 5:00 PM dinner), synced directly to the public invitation timeline.
  - **Settings (`កែប្រែ`)**:
    - Manage couple & parent names, ceremony date/time, venue/address, Google Maps URL, visibility (`public` vs. `private`), duplicate-guest-name toggle, cover image, and USD/KHR KHQR images, plus full data ZIP export.

#### 4B. Secondary Primary Focus — Public Wedding Invitation (`/`)
- `CurtainStage`: Controlled open state, `body.loading` lock, `prefers-reduced-motion` auto-open, unmount after `2800ms` transition.
- `SiteNav`: Responsive top/bottom bar, `IntersectionObserver` active section tracking, link to `/camera` (when enabled).
- `HeroSection`: Reads `?code=` via `useSearchParams`, fetches `GET /api/wishes?code=...`, renders personalized greeting, parent blocks, couple names, date lockup, couple portrait with fallback, and action links.
- **Add to Calendar** *(TheapKa-inspired)*: `.ics` / Google Calendar button directly on the hero/countdown section.
- `AtmosphereLayer`: `useEffect` managing `<canvas class="gold-dust-canvas">` particle loop + floating butterflies, respecting `prefers-reduced-motion` and `visibilitychange`.
- `CountdownSection`: `useWeddingCountdown` hook using `Intl.DateTimeFormat` timezone resolution for `Asia/Phnom_Penh`.
- `GallerySection` + `PhotoViewerDialog`: 11-photo asymmetric grid, native `<dialog>` ref with keyboard (`ArrowLeft`/`ArrowRight`/`Escape`), backdrop click, and touch swipe handlers.
- `TimelineSection`: Reads from `schedule_items` (with fallback to static 4-stage moments) with `IntersectionObserver` staggered reveal and `<details>` accordions.
- `VenueSection`: Venue letter + dynamic Google Maps URL + optional venue QR code.
- `WishesSection`: Controlled form (`#wish-form`), disabled when no/invalid code, pre-fills existing wish, submits `POST /api/wishes`.

#### 4C. Deferred Phase — Guest Story Booth (`/camera`) & Telegram Upload
> Deferred until the Admin Dashboard and Public Invitation are complete.
- `useCameraStream` hook: Secure-context check, `getUserMedia` (4K ideal + `enumerateDevices` fallback), `pagehide`/`pageshow` lifecycle, categorized error states + retry.
- `CameraControls`: Flip camera, torch/flash toggle (when `capabilities.torch`), continuous focus/exposure/WB setup, tap-to-focus (`pointsOfInterest` + `single-shot` + focus ring), fullscreen request on first interaction.
- `useCameraZoom`: Hardware zoom (`applyConstraints`) + digital fallback, `ZoomChips` (click + `220ms` long-press scrub), two-finger pinch gesture.
- `WeddingStyleOverlay`: 5 styles (`Wedding Classic`, `Khmer Luxury`, `Emerald Garden`, `Cartoon Couple`, `Retro Film`), horizontal swipe cycling, `<canvas>` overlay synced via `ResizeObserver` and `requestVideoFrameCallback`, one-time discovery hint.
- `Capture & Upload`: Offscreen `<canvas>` crop/filter/mirror/overlay composition -> JPEG `0.98` blob -> `Retake` / `Send Photo` -> IndexedDB (`wedding-story-booth` / `sent-photos`) + async `POST /upload` to Telegram.

### Phase 5: Data Migration, Verification & Cutover
1. **Data Migration**:
   - Export existing Cloudflare D1 tables (`guests`, `wishes`, `photos`) to JSON/CSV and load into PostgreSQL, preserving `id`, `invite_code`, `invite_status`, `source_key`, and timestamps.
2. **Automated Testing**:
   - **FastAPI (`pytest` + `httpx`)**: Integration tests for login/JWT, rate limiting, invite code uniqueness, CSV idempotency, wish upsert, and mocked Telegram `/upload`.
   - **PostgREST**: Verify `web_anon` cannot `SELECT` from `guests` or `wishes` directly; verify `wedding_admin` JWT can CRUD.
   - **Frontend**: Playwright/Vitest tests for curtain, language switch (`km` <-> `en`), wish submission with `?code=`, gallery lightbox, camera error handling, and dashboard CRUD + CSV import.
3. **Cutover**:
   - Deploy PostgreSQL + PostgREST + FastAPI + React bundle behind a single domain or strict `CORS_ORIGIN` allowlist.

---

### Phase 6: CI/CD & Vercel Deployment Architecture (Small-to-Medium Scale)

1. **Hosting Topology**:
   - **Frontend (React + Vite)** → **Vercel**:
     - Root directory set to `frontend/`.
     - `frontend/vercel.json` configured with SPA fallback rewrite (`/(.*) -> /index.html`), security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`), and optional `/api/*` & `/rest/*` proxy rewrites (eliminating CORS issues).
     - Automatic **Preview Deployments** on every Pull Request and **Production** deployment on `main`.
   - **Database & PostgREST** → **Managed PostgreSQL + PostgREST** (e.g., Supabase, which provides PostgreSQL + PostgREST + pooling natively, or Neon/RDS + PostgREST container):
     - Separate `staging` and `production` databases.
   - **FastAPI Backend** → **Container Host (Railway / Fly.io / Render)** *(recommended)* or Vercel Python Functions:
     - Running FastAPI as a container on Railway/Fly.io/Render keeps `asyncpg` connection pooling warm and avoids Vercel Serverless's 4.5 MB body limit when `/upload` (up to 20 MB photos) is enabled in Phase 4C.

2. **GitHub Actions CI/CD Pipeline (`.github/workflows/ci.yml` & `deploy.yml`)**:
   - **On every Pull Request**:
     - **Frontend Job**: `npm ci` → `eslint` → `tsc --noEmit` → `vitest` → `vite build`.
     - **Backend Job**: Python 3.12 + `ruff check` + `ruff format --check` + `pytest` against a `postgres:16-alpine` GitHub Actions service container.
     - **DB Migration Check**: Apply `db/migrations/*.sql` cleanly on a fresh Postgres 16 container and verify PostgREST RLS (`web_anon` vs `wedding_admin`).
     - **Vercel Preview**: Automatically builds and comments a preview URL on the PR.
   - **On merge to `main` (Production)**:
     - Run DB migrations (`db/migrations/*.sql`) against production PostgreSQL.
     - Deploy FastAPI container and verify `GET /` health check (`200 { "status": "ok" }`).
     - Trigger/promote Vercel production deployment with production env vars (`VITE_API_URL`, `VITE_POSTGREST_URL`).

3. **Professional Standards, Clean Architecture & Anti-Spaghetti Rules**:
   - **Environments**: `local` (`docker-compose.yml`) → `preview/staging` (PRs) → `production` (`main`).
   - **Secrets Management**: Store `PGRST_JWT_SECRET`, `ADMIN_PASSWORD`, `DATABASE_URL`, `BOT_TOKEN`, `CHAT_ID`, and `VERCEL_TOKEN` in GitHub Actions Secrets / Vercel / host secret stores—never in git.
   - **Observability**: Structured JSON logs in FastAPI, request-ID propagation, and `/health` readiness probes.
   - **Frontend Modularity & Reusability (React + TS)**:
     - Break monolithic files (`dashboard.html` 692 lines, `camera.html` 2,215 lines) into small, single-purpose modules: `components/ui/` (`Button`, `Modal`, `DataTable`, `StatCard`, `StatusBanner`, `QrCodeCard`), `hooks/` (`useWeddingCountdown`, `useGuestFilter`, `useScrollSpy`, `useCameraStream`, `useCameraZoom`), and `lib/api.ts` (typed fetch wrapper with centralized error & 401 handling).
     - Keep JSX components focused on presentation; extract all state/API/hardware logic into hooks and services.
     - Enforce `strict: true` in `tsconfig.json`, ESLint, and Prettier.
   - **Backend Layered Architecture (FastAPI)**:
     - Separate concerns strictly: `routers/` (HTTP routing & validation) → `services/` (business logic: invite code generation, CSV batching, JWT minting, Telegram upload) → `repositories/` (`asyncpg` SQL queries) → `schemas/` (Pydantic v2 DTOs) → `core/` (`config.py`, `security.py`, `rate_limit.py` via `Depends()`).
     - Never put raw SQL or business logic directly inside FastAPI route handlers.
