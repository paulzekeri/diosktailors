# DIOKS FashionSuite — app

Phone-first Expo (SDK 58) app. One codebase → web PWA, iOS and Android. Client brand identity: logo green `#0C7A1B`, forest ink, ivory paper, blended hero photograph (plan §4.2).

Planning docs are versioned in [`docs/`](docs/): **`docs/DIOKS_FashionSuite_Design_and_Dev_Plan.md`** carries the live build status (header box, §7.1 per-phase ticks, §7.0b session log) — read that first when picking the project up. Scope/deferrals: `docs/DIOKS_Tailors_MVP_Scope_Deferrals_and_V1.1.md`. Raw briefs: `docs/prd.txt`, `docs/srf.txt`, `docs/pcd.txt`.

## Run it

```bash
npm install
npm start          # Expo dev server — press w for web, or scan the QR with Expo Go
npm run web        # web only
npm run typecheck  # tsc --noEmit
npm test           # vitest (pure logic: dates, auth, subscription, trash, due engine)
npm run build:web  # production SPA export into dist/ (dev surfaces hidden)
npm run brand:icons # re-render icon/favicon/splash/PWA PNGs from assets/brand/mark.svg
npm run e2e:web    # journey test against dist/ (15 steps; needs Chrome)
npm run e2e:web -- --a11y    # + accessibility audit and 130% zoom shots
npm run e2e:web -- --screens # + 38 review screenshots
npm run e2e:web -- --devices # + iPhone SE / 13 / Pixel 6a viewports and overflow check
EXPO_PUBLIC_SHOW_DEV=1 npm run build:web   # demo build: keeps /dev/gallery for the client
```

On a real phone: `npm start`, then scan the QR code (same Wi-Fi).

> **Typed routes gotcha:** after adding or renaming a route file, run `npm start` once — Expo regenerates `.expo/types/router.d.ts`. Until then `npm run typecheck` reports valid new paths as type errors.

## What exists today (P0–P8 + R2, mock data)

Phase status, gate caveats and the next task live in `docs/DIOKS_FashionSuite_Design_and_Dev_Plan.md` (§7.0c for the client-feedback round, §7.1 + §7.0b for phases and sessions). Summary: **the R2 round is built (5 Dec 2026).** R2.1 shipped the five quick wins; R2.2a–f rebuilt measurements **per garment** (14-garment catalogue, chooser, upsert entry, share on WhatsApp, categories manager, body diagram) and deleted versioning; R2.3 added the **More** hub, the bell feed, support and the plan gate. **Next: the client's R2 walkthrough and the re-signature** (`docs/P9_DEMO_SCRIPT.md` now includes the R2 route), then **P10 · Supabase** with the measurement schema in §9.4–9.5.

| Area | State |
|---|---|
| Expo SDK 58 project, TypeScript strict, `@/*` alias | done |
| `app.json`: SPA output (`web.output: "single"`), scheme `dioksfashionsuite`, bundle IDs | done |
| Design tokens (`src/theme/tokens.ts`) — logo green `#0C7A1B`, forest `#16301B`, ivory `#F8F7F2`, mint/sage, type, spacing, radius, elevation (e0–e3 + ambient/brand/focus/top), washes, motion | done (client identity 26 Nov 2026) |
| Brand: client emblem in SVG (`BrandMark`), source `assets/brand/mark.svg`, generated app icon / favicon / splash / Android layers / PWA icons, wordmark | done |
| Landing to the client reference: blended hero photo (`HeroBackdrop` gradients), 42px logo tile + menu, italic-emphasis headline + rule, 56px pill CTA with icon slots, outlined CTA, filled-icon trust row, measurement card with four 28px glyphs, forest feature card | done |
| Phone shell `AppFrame` — 430px max, centred frame on desktop, full-bleed on phones, backdrop glow | done |
| Components: `AppText`, `Button`, `Card`, `StatusPill`, `Avatar`, `Screen`, `Wash`, `BrandMark`, `TextField`, `Checkbox`, `Stepper`, `Skeleton`, `Sheet`, `ConfirmDialog`, `Toast`, `SegmentedTabs`, `SearchField`, `EmptyState`, `SettingsSection`, `ReadOnlyBanner`, `PaywallNotice` | done |
| Landing screen (`src/app/(public)/index.tsx`) | done (Phase 1) |
| Auth: login / register / forgot / reset (`src/app/(auth)`) | done — Phase 2, mock accounts |
| Session provider + guards (`(app)/_layout.tsx`, `(onboarding)/_layout.tsx`) | done |
| Onboarding: welcome → business → unit/template → referral → done | done — creates the profile, seeds the chosen template, starts the 14-day trial, writes the P7 defaults |
| Logo upload with client-side compression (`expo-image-manipulator`, 512px / 70%) | done — shared by onboarding and Settings |
| 5-tab shell: Home · Customers · Projects · Due · Settings — docked forest-green bar with an active pill (5 inline SVG icons, ~3 KB) | done |
| Home dashboard: display-size greeting + presence dot, trial card with **days left**, 4 textured stat tiles, quick actions, deliveries with inline status + view details, celebrations with 1-tap WhatsApp, recent customers | done |
| Due tab | done (P8): overdue / today / this week from the due engine, pickups as follow-ups, per-row WhatsApp preview, reminder-state card |
| Due engine (`features/due/engine.ts`) | done (P8): deliveries, pickups, birthdays and anniversaries; studio-timezone day boundaries; ISO-date maths (DST-proof); +30-day clock tested |
| WhatsApp sending | done (P8): kind → saved template, tokens filled (first name, job, date, business), preview sheet, digits-only `wa.me` link; edit jumps to Settings |
| Device reminders | done (P8): `expo-notifications`, permission requested only on the switch, nearest 20 scheduled at the saved time, Android channel, cancel on off; browsers fall back to the in-app list |
| Home "Today" card | done (P8): overdue / due today / next 7 days, opens Due; celebrations send through the same preview sheet |
| Customers tab | done (P4): CRUD, soft delete + restore, E.164, duplicate warning |
| Projects tab + detail | done (P5): five filters, status machine enforced in the data layer, new/edit job, reopen, archive by year, attachments |
| Measurements (R2.2a) | done: `Category` / `CategoryField` / `CategoryMeasurement` types, 14-garment catalogue (`src/data/categories.ts`), `categories.list/save/archive` with `read_only` for platform rows, idempotent seed, hooks |
| Measurement compare | **deleted by client feedback** (R2.2c) — one editable measurement per customer + garment, no versions |
| Templates | **replaced by categories** (R2.2e) — the field editor becomes the Categories manager; the platform catalogue is read-only to tailors |
| Settings hub | done (P7): studio / plan / data sections, derived subscription state, read-only banner when expired |
| Business profile (settings) | done (P7): same form as onboarding plus logo replace, saves through `repo.business.save` |
| Preferences | done (P7): unit, default template, reminders on/off + time, theme disabled with copy |
| WhatsApp messages | done (P7): six editable messages, four tokens, live preview with sample customer, restore default |
| Subscription + paywall | done (P7): status/dates/inclusions, mock renewal, paywall with read-only reassurance (`/paywall`) |
| Referral | done (P7): code, WhatsApp invite, copy, joined list, credit card stating the descope |
| Export | done (P7): scope, format, email target, preparing → ready (real file in P15) |
| Recently deleted (`/trash`) | done (P7): 30-day countdown, restore, delete now |
| Danger zone | done (P7): sign out everywhere, purge the bin, delete account with typed confirmation and a cancellable scheduled state |
| Read-only mode | done (P7): `useReadOnly()` gates every write screen (paywall notice), action buttons disable, repository rejects writes |
| Mock repository: auth, business, settings, whatsapp, referrals, account, customers, measurements, templates, projects, reminders, subscription | done — AsyncStorage-persisted, 350–700 ms latency, expiry gate, `MOCK_VERSION` 2 |
| Component gallery (`/dev/gallery`) | done — used for design review |
| PWA manifest, icons, `_redirects`, `vercel.json` | done |
| Email verification screen | Phase 11 (needs real Supabase email confirmation) |

## Demo accounts (mock data)

Password for all three: `demo1234`

| Email | What it shows |
|---|---|
| `adaeze@dioks.app` | Active studio, 9-day trial, 6 customers, 8 projects, 2 measurement versions, 2 customers in the trash (7 and 28 days left), 2 referrals, 6 WhatsApp messages |
| `expired@dioks.app` | Expired subscription — the whole UI is read-only (paywall notice on every write screen), the repository rejects writes, and **Renew** on the paywall restores editing |
| `new@dioks.app` | No business profile yet — run the full onboarding flow (business → unit/template → referral → done) |

After onboarding, the dashboard shows the seeded studio data; a brand-new signup starts with empty states instead.


Reset the demo data at any time from a dev build with `resetMockDatabase()` (`src/data/mock/mockRepository.ts`), or from **Design system → Reset demo data**.

## P9 demo, R2 feedback & sign-off

- **R2 round (5 Dec 2026):** the client's 13 requests after testing the demo — scope, decisions and per-step status are in `docs/DIOKS_FashionSuite_Design_and_Dev_Plan.md` **§7.0c**; the measurement re-architecture has its own spec, `docs/R2_2_MEASUREMENTS_SPEC.md`
- **Sign-off form:** `docs/P9_SIGNOFF.md` — the design-freeze gate. **The signature is void for every screen R2 changed** and is re-taken after R2.2 + R2.3
- **Walkthrough:** `docs/P9_DEMO_SCRIPT.md` — two minutes, click by click (re-scripted for the category flow when R2.2b lands)
- **Screen evidence:** `docs/P9_REVIEW_PACK.md` — the 38 built screens mapped to §5.2 (regenerate with `-- --screens` after R2)
- **Demo build:** `EXPO_PUBLIC_SHOW_DEV=1 npm run build:web` (keeps the design-system CTA and `/dev/gallery`); a plain `npm run build:web` hides both and redirects `/dev/gallery` to the landing
- **Journey test:** `npm run e2e:web` (15 steps, real login, fails loudly) · `-- --a11y` adds the audit · `-- --screens` writes the review screenshots to `.tmp-shots/e2e/screens`
- **Home backdrop preview:** Home carries the “forest dusk” sky from the client's paywall reference; `EXPO_PUBLIC_BACKDROP=night` switches to the reference's indigo. The other screens stay light until the client decides whether to roll it out (`docs/DIOKS_FashionSuite_Design_and_Dev_Plan.md` §7.0b session 18).



## Structure

```
src/
  app/            # expo-router routes: (public), (auth), (app), (admin), dev
    (app)/settings/   # business, preferences, whatsapp-templates, subscription,
                      # referral, export, danger
    (app)/trash.tsx   # 30-day recycle bin (customers/deleted redirects here)
    (app)/paywall.tsx # expired state + mock renewal
  components/
    layout/       # AppFrame, Screen
    ui/           # AppText, Button, Card, StatusPill, Avatar, Wash, BrandMark,
                  # SettingsSection, ReadOnlyBanner, PaywallNotice, …
  features/
    business/     # profile schema + the form onboarding and settings share
    customers/ measurements/ projects/ templates/
    due/          # pure engine, useDueItems, reminder scheduler
    settings/     # business, preferences, referral, account hooks
    subscription/ # phase/read-only hooks + paywall copy
    whatsapp/     # token renderer, send/compose, preview sheet, hooks
  data/           # types, Repository contract, mock (seed v2), WhatsApp defaults
  lib/            # date, timeZone, phone, units, subscription, trash, reminders,
                  # notifications (native bridge), clipboard, navigation
  theme/          # tokens.ts (single source of truth: colours, type, spacing, elevation)
assets/
  brand/mark.svg  # emblem source — npm run brand:icons regenerates every PNG
  images/         # app icon, favicon, splash, Android layers, hero-tailoring.jpg
public/           # index.html template, manifest, icons, _redirects
scripts/          # render-brand-icons.js (Chrome rasteriser, no image dependency)
```

## Non-negotiables (from the plan)

- Content never exceeds **430px**; no desktop layout exists.
- No hard-coded colours — add a token in `src/theme/tokens.ts`.
- Touch targets ≥44px, contrast ≥4.5:1, text scales to 130%.
- Screens never call Supabase directly: `screen → hook → repository → mock | supabase`.
- Every list needs loading, empty, error and offline states.

## Deployment

Static SPA export — no server, no database (Supabase lands in P10). Full click-by-click walkthrough:
**`docs/DEPLOY_CLIENT_TEST.md`** (Vercel + cPanel, plus the blurb and credentials to send the client).

| Host | Build command | Output | SPA fallback |
|---|---|---|---|
| **Vercel** (recommended) | `npm run build:web` | `dist` | `vercel.json` rewrites |
| **cPanel / Apache** | build locally, upload `dist/` | — | `public/.htaccess` (ships inside `dist/`) |
| Cloudflare Pages | `npm run build:web` | `dist` | `public/_redirects` |

- Fastest Vercel path: `cd app; npx vercel --prod` (framework preset **Other**, root directory `./`).
- `dist/` is git-ignored on purpose — the host builds it. Never commit it.
- **cPanel caveat:** upload to a **subdomain** document root (`public_html/dev`), not a subfolder —
  the exported HTML points at `/_expo/...` from the server root. A subfolder needs
  `expo.experiments.baseUrl` in `app.json` plus a matching `RewriteBase`.
- HTTPS is required before the client can add the app to a phone's home screen (AutoSSL on cPanel,
  automatic on Vercel).
- A plain build hides the "View the design system" CTA and `/dev/gallery`;
  `EXPO_PUBLIC_SHOW_DEV=1 npm run build:web` keeps them for a design review.
