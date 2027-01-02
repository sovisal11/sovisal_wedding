---
name: sovisal-wedding-architecture
description: Complete feature specification, codebase analysis, and migration reference for the Sovisal & Chhun Y wedding web application (plain HTML/CSS/JS + Cloudflare Worker/D1 -> ReactJS + FastAPI + PostgREST/PostgreSQL).
---

# Sovisal & Chhun Y Wedding — Project & Feature Specification (`skill.md`)

This document is the canonical reference for the **Loeung Sovisal & LY Chhun Y** wedding web application (`sovisal_wedding`). Use it to understand every existing feature, API contract, database schema, visual/UX detail, and edge case before modifying or migrating the codebase.

---

## 1. Project Overview

- **Couple**: Loeung Sovisal (`លឿង សុវិសាល`) & LY Chhun Y (`លី ឈុនអ៊ី`)
- **Parents**:
  - Groom: H.E. Doung Loeung & LCT Sean Kimnang
  - Bride: Mr LY Youlong & Mrs Sam Keang
- **Event**: `2027-01-18` at `3:30 PM` (`Asia/Phnom_Penh`), Tonle Bassac Restaurant Function Hall, Phnom Penh, Cambodia.
- **Current Stack**:
  - **Frontend**: Static HTML5, CSS3, Vanilla ES6+ JavaScript (`index.html`, `camera.html`, `dashboard.html`, `css/wedding.css`, `js/wedding.js`, `content/khmer.js`, `content/english.js`).
  - **Backend**: Cloudflare Worker (`worker.js`) + Cloudflare D1 (SQLite) (`0001_dashboard.sql`, `0002_guest_management.sql`).
  - **Integrations**: Telegram Bot API (`sendPhoto`), Google Fonts, `lucide@latest` (icons), `qrcodejs@1.0.0` (QR generation).
- **Target Stack (MVP)**:
  - **Frontend**: ReactJS (Vite + TypeScript)
  - **Backend**: FastAPI (Python, Uvicorn + asyncpg/SQLAlchemy + httpx)
  - **Database & REST Layer**: PostgreSQL + PostgREST

---

## 2. Repository File Inventory

| Path | Purpose |
| --- | --- |
| `index.html` | Public bilingual wedding invitation page |
| `css/wedding.css` | Invitation styling, curtain theatre, Khmer typography rules, responsive & reduced-motion rules |
| `js/wedding.js` | Invitation config, i18n engine, curtain, countdown, gallery lightbox, canvas particles, wish form |
| `content/khmer.js` | Primary ceremonial Khmer (`km`) copy (`window.khmerContent`) |
| `content/english.js` | Secondary English (`en`) copy (`window.englishContent`) |
| `camera.html` | Self-contained "Wedding Story Booth" camera app, filters, IndexedDB gallery, Telegram upload |
| `dashboard.html` | Self-contained private admin dashboard (login, stats, guests, QR, CSV import, wishes, photos) |
| `worker.js` | Cloudflare Worker API (`/` health, `/upload`, `/api/wishes`, `/api/admin/*`) |
| `0001_dashboard.sql` | Initial D1/SQLite schema (`guests`, `wishes`, `photos`, `api_rate_limits`) |
| `0002_guest_management.sql` | Migration adding `guests.invite_status` and `photos.guest_id` |
| `guests.csv` | Seed CSV (`id,name`) for one-time legacy guest import |
| `ASSET-MANIFEST.md` | Manifest mapping Khmer kbach SVGs and pre-wedding photo paths |
| `assets/` | Fonts (`KhmerOS_siemreap.ttf`, `KhmerOS_muollight.ttf`), SVGs (monogram, kbach, florals, paper, butterfly), 11+ pre-wedding photos |

---

## 3. Complete Existing Feature Inventory

### 3.1 Public Wedding Invitation (`index.html`, `css/wedding.css`, `js/wedding.js`, `content/*.js`)

1. **Theatre Curtain Opening (`#curtain-stage`)**
   - Full-viewport modal overlay (`role="dialog"`, `aria-modal="true"`) with velvet left/right curtain panels, fold gradients, swags, diamond-accented crown, theatre spotlight breath animation, `sy-monogram.svg`, subtitle, and `#open-curtain` button.
   - Locks body scroll (`body.loading`) until opened.
   - Clicking `#open-curtain` triggers `.open` CSS transition (`2.35s` curtain slide + `0.8s` welcome fade), sets `aria-expanded="true"`, unlocks scroll, and removes `#curtain-stage` from DOM after `2800ms`.
   - Auto-opens immediately when `prefers-reduced-motion: reduce` is active.

2. **Bilingual Internationalization (`km` & `en`)**
   - Default language is Khmer (`km`), persisted in `localStorage` under `wedding-language`.
   - Floating `.language-switcher` (`KH` / `EN` pill) updates `html[lang]`, `body.language-km`, all `[data-i18n]` nodes, couple/parent names, Khmer/English date numerals (`១៨ មករា ២០២៧` vs `January 18, 2027`), timeline cards, venue description, wish form labels/placeholders/status, `document.title`, `og:title`/`twitter:title`, and ARIA labels.
   - Khmer typography uses local `@font-face` (`Khmer OS Siemreap` for body with `line-height: 1.9`, `Khmer OS Muol Light` for headings, `.ceremonial-heading`, `.section-kicker`, `.family`, `.names`, `.guest-greeting`, `#venue-name`, `.footer-names`).

3. **Navigation & Scroll-Spy (`.site-nav`)**
   - Desktop: fixed `74px` top bar with monogram link, 4 section links (`#hero`, `#countdown`, `#timeline`, `#schedule`), and `camera.html` CTA.
   - Mobile (`<= 900px`): top bar shrinks to `64px` with icon-only camera button; `.nav-links` moves to a fixed `54px` bottom tab bar.
   - `IntersectionObserver` (`rootMargin: '-40% 0px -55% 0px'`) highlights the active section link.
   - Fine-pointer scroll listener updates `--hero-drift` CSS variable.

4. **Personalized Hero Invitation (`#hero`)**
   - Reads `?code=<8-char-code>` from `window.location.search`.
   - Calls `GET /api/wishes?code=...` to fetch guest name and any existing wish.
   - Displays `Dear <guestName>,` in `#guest-greeting` and loads existing wish into `#guest-message` if present.
   - Renders groom's parents, diamond family seal, bride's parents, couple names, ceremonial date lockup, location, action links (`#schedule`, `camera.html`), and framed couple photo (`assets/photos/pre-wedding/photo-01.jpg` with `onerror` fallback).

5. **Atmospheric Effects**
   - `initializeAtmosphere()`: creates `<canvas class="gold-dust-canvas">` with animated gold particles (`34` desktop / `16` mobile) with subtle scroll parallax.
   - Animates `.floating-butterfly` elements (`butterfly-one`, `butterfly-two`; removes second butterfly on mobile `<= 900px`), cancels animation frame when `document.hidden`.
   - Completely skipped under `prefers-reduced-motion: reduce`.

6. **Live Wedding Countdown (`#countdown`)**
   - Computes target UTC timestamp for `2027-01-18 3:30 PM` in `Asia/Phnom_Penh` using `Intl.DateTimeFormat` iterative timezone resolution.
   - Updates `#count-days`, `#count-hours`, `#count-mins`, `#count-secs` every `1000ms` (clamped to `00` once passed).

7. **Pre-Wedding Gallery & Lightbox (`#gallery`, `#photo-viewer`)**
   - Renders `preWeddingPhotos` (11 photos) into an asymmetric 12-column CSS grid (2-column on mobile), eager-loading first 3 and lazy-loading the rest, with `01 / 11` labels.
   - Keyboard-accessible cards (`tabIndex="0"`, `Enter`/`Space` open).
   - Native `<dialog id="photo-viewer">` modal with prev/next buttons, close button, `ArrowLeft`/`ArrowRight`/`Escape` keys, backdrop click to close, touch swipe (`> 45px`), and `document.documentElement.style.overflow = 'hidden'` scroll lock.

8. **Celebration Timeline (`#timeline`)**
   - 4 alternating left/right moments (`A warm welcome`, `The ceremony`, `Cocktail hour`, `Dinner & dancing`) along a central spine.
   - Staggered reveal (`100ms * index`) via `IntersectionObserver` (`threshold: 0.18`).
   - Expandable native `<details>`/`<summary>` accordions with rotating `+` icon.

9. **Venue Section (`#schedule`)**
   - Decorative CSS lantern/temple silhouette panel + paper letter card showing venue name, localized description, and Google Maps link (`weddingConfig.googleMapsUrl` or encoded `https://maps.google.com/?q=...`).

10. **Private Wish Form (`#wishes`, `#wish-form`)**
    - Disabled by default unless a valid `?code=` is verified.
    - Validates non-empty message (`maxlength="2000"`).
    - Submits `POST /api/wishes` with `{ code, message }`; updates button text to "Update your wish" and displays confirmation status.

---

### 3.2 Guest Story Booth / Camera (`camera.html`)

1. **Fullscreen Camera Lifecycle & Environment Checks**
   - Checks secure context (`HTTPS` or `localhost`/`127.0.0.1`/`[::1]`), `navigator.mediaDevices`, and `getUserMedia`.
   - Requests `video` with `facingMode: { exact: nextFacingMode }` and ideal `3840x2160`; falls back to `enumerateDevices()` matching front/rear labels or alternate device IDs if `OverconstrainedError` / `NotFoundError`.
   - Categorizes errors (`HTTPS required`, `Browser unsupported`, `Permission denied`, `Camera unavailable`, `Other camera error`) with a `Retry Camera Access` button.
   - Tears down media tracks on `pagehide`; restores stream on `pageshow` (`event.persisted`).
   - Requests fullscreen (`navigationUI: 'hide'`) on load and first pointer/key interaction.

2. **Hardware Camera Controls**
   - **Flip Camera (`#flip-button`)**: Toggles between `environment` and `user`; mirrors live preview (`--preview-mirror: -1`) and capture canvas when using front camera.
   - **Flash / Torch (`#flash-button`)**: Shown only when `track.getCapabilities().torch === true`; toggles `torch` constraint.
   - **Continuous Modes**: Attempts to enable `continuous` for `focusMode`, `exposureMode`, and `whiteBalanceMode`.
   - **Tap-to-Focus**: Tapping the preview positions `#focus-indicator` ring and applies `pointsOfInterest` (accounting for `object-fit: cover` aspect ratio crop and front-camera mirroring) and `single-shot` `focusMode` when supported.

3. **Zoom System (`#zoom-chips`, Pinch, Scrub)**
   - Uses hardware `capabilities.zoom` via `track.applyConstraints` when available; falls back to digital zoom (`1x`–`5x`) via CSS `scale()` and canvas crop.
   - Preset chips (`0.5x`, `1x`, `2x`, `5x` filtered to supported range).
   - Long-press (`220ms`) horizontal drag on zoom chips smoothly scrubs zoom.
   - Two-finger pinch gesture on `.app` adjusts zoom continuously.

4. **5 Wedding Styles & Live Canvas Overlay (`#style-overlay`)**
   - Horizontal swipe (`> 52px`) cycles through 5 styles:
     1. `Wedding Classic` (`❧`, `#f3dda5`, `saturate(0.72) contrast(1.07) brightness(1.03)`)
     2. `Khmer Luxury` (`❖`, `#f4d378`, `sepia(0.2) saturate(1.2) brightness(1.04)`)
     3. `Emerald Garden` (`❧`, `#d8e6bf`, `saturate(0.84) hue-rotate(8deg) contrast(1.04)`)
     4. `Cartoon Couple` (`♡`, `#ffe4df`, `saturate(1.16) contrast(1.02) brightness(1.03)`)
     5. `Retro Film` (`✦`, `#fff0cb`, `sepia(0.24) saturate(0.82) contrast(1.12)`)
   - Renders frame borders, corner glyphs, and bottom couple banner (`LY Chhun Y ♥ Loeung Sovisal` / `18 January 2027`) onto `#style-overlay` synced via `ResizeObserver`, `orientationchange`, and `requestVideoFrameCallback`.
   - Shows one-time animated discovery hint (`← Swipe to explore wedding styles →`) for `4.6s`.

5. **Capture, Review & Export**
   - Crops `video` frame to match `object-fit: cover` viewport + digital zoom, applies CSS filter and mirror transform, composites style overlay, exports JPEG (`0.98` quality) via `canvas.toBlob`.
   - Displays preview with `Retake` and `Send Photo` buttons.

6. **Local Session Gallery (`IndexedDB`) & Sharing**
   - Persists sent photos in IndexedDB (`wedding-story-booth`, store `sent-photos`) with `navigator.storage.persist()`.
   - Bottom-left `#gallery-button` shows latest photo thumbnail and opens `#gallery-dialog`.
   - Grid view -> Detail view with swipe left/right navigation cues, `Back`, `Close` (`Escape` key supported), and `Download` (uses `navigator.share({ files: [file] })` when supported, falling back to `<a download="wedding-photo-<order>.jpg">`).

7. **Telegram Upload Pipeline**
   - `Send Photo` saves to IndexedDB immediately, resets camera to live mode, and asynchronously `POST`s `multipart/form-data` (`photo`, `photoId`, `timestamp`, `style`, `orientation`) to `/upload`, updating `delivery.telegram` (`pending` -> `sent` | `failed`) in IndexedDB.

---

### 3.3 Private Admin Dashboard (`dashboard.html`)

1. **Authentication**
   - Password form (`POST /api/admin/login`), stores bearer token in `sessionStorage` (`wedding-dashboard-token`).
   - Any `401` response automatically logs out and returns to `#login-view`.

2. **Summary Stats & Tabs**
   - 3 stat cards: `Total Guests`, `Total Wishes`, `Total Photos` (`telegram_status = 'sent'`).
   - 3 tabs (`Guests`, `Private Wishes`, `Photos`) with ARIA `role="tablist"`/`role="tabpanel"`.

3. **Guest Management**
   - Add / Edit guest name (`POST /api/admin/guests`, `PUT /api/admin/guests/:id`).
   - Delete guest with confirmation (`DELETE /api/admin/guests/:id`, cascades wishes).
   - Displays `Name`, `Invite Code` (8-char), clickable `Invite Link` (`index.html?code=...`), `Invite Status` (`Invited` / `Not Invited`), lazy-rendered `QRCode.js` (`184x184` via `IntersectionObserver`), and `Copy link` / `Edit` / `Delete` actions.
   - Client-side search (name or code), filter (`All Guests`, `Invited`, `Not Invited`), and sort (`Name A → Z`, `Name Z → A`, `Newest First`, `Oldest First`).
   - **Note on Existing Gap**: `invite_status` exists in the DB (`0002_guest_management.sql`) and is displayed/filtered in `dashboard.html`, but `worker.js` does not yet expose an endpoint to toggle `invite_status`.

4. **One-Time CSV Import (`guests.csv`)**
   - Fetches `guests.csv`, parses RFC-4180 CSV (`id,name`), batches up to `500` rows per request to `POST /api/admin/guests/import`, using `source_key = legacy:<sourceId>` to skip duplicates idempotently.

5. **Private Wishes & Photo Records**
   - `Private Wishes` tab: lists `guest_name`, `message`, `updated_at` ordered newest first, with `Refresh`.
   - `Photos` tab: lists `photo_id`, `style`, `orientation`, `captured_at`, `telegram_status` ordered newest first, with `Refresh`.

---

### 3.4 Backend API & Database (`worker.js`, `0001_dashboard.sql`, `0002_guest_management.sql`)

- **Endpoints**:
  - `GET /` -> `{ status: "ok" }`
  - `POST /upload` -> Validates `photo` (<= 20 MB, `image/jpeg|png|webp`), `photoId`, `timestamp`, `style`, `orientation`; deduplicates already-`sent` `photoId`; inserts/updates `photos` as `pending`; forwards to Telegram `sendPhoto`; updates `sent`/`failed` + `telegram_message_id`.
  - `GET /api/wishes?code=...` -> Rate-limited (120 / 10m per IP); returns `{ guest: { name }, wish }`.
  - `POST /api/wishes` -> Rate-limited; validates 8-char code & 1–2000 char message; upserts `wishes`.
  - `POST /api/admin/login` -> Rate-limited (8 / 15m per IP); verifies `ADMIN_PASSWORD`; returns 8-hour HMAC-SHA256 token.
  - `GET /api/admin/dashboard` -> Counts of guests, wishes, sent photos.
  - `GET /api/admin/guests`, `POST /api/admin/guests`, `POST /api/admin/guests/import`, `PUT /api/admin/guests/:uuid`, `DELETE /api/admin/guests/:uuid`.
  - `GET /api/admin/wishes`, `GET /api/admin/photos`.
- **Invite Code Alphabet**: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (32 chars, excludes `I`, `O`, `0`, `1`; length `8`).

---

## 4. Guardrails for the React + FastAPI + PostgREST Migration

1. **Preserve Visual & Cultural Fidelity**: Keep the exact color palette (`#581F2A`, `#39191D`, `#63372F`, `#C4A16A`, `#DCC49A`, `#F3E8D6`, `#271B19`), Khmer fonts (`Khmer OS Siemreap`, `Khmer OS Muol Light`), kbach SVGs, and mobile bottom-nav layout.
2. **Do Not Expose `guests` Publicly via PostgREST**: Public wish lookup by `invite_code` must go through a FastAPI endpoint or a `SECURITY DEFINER` Postgres RPC so anonymous users cannot list all guests or invite codes.
3. **Preserve Camera Hardware & Offline Resilience**: Keep `camera.html`'s exact `getUserMedia` fallback chain, `object-fit: cover` crop math, `IndexedDB` local persistence, and async Telegram upload behavior.
4. **Preserve Accessibility & Motion Preferences**: Keep `prefers-reduced-motion` bypasses, ARIA live regions (`role="status"`), keyboard navigation in the gallery dialog, and skip links.
