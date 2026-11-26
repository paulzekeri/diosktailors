# DIOKS FashionSuite — app

Phone-first Expo (SDK 58) app. One codebase → web PWA, iOS and Android. Client brand identity: logo green `#0C7A1B`, forest ink, ivory paper, blended hero photograph (plan §4.2).

Planning docs are versioned in [`docs/`](docs/): **`docs/DIOKS_FashionSuite_Design_and_Dev_Plan.md`** carries the live build status (header box, §7.1 per-phase ticks, §7.0b session log) — read that first when picking the project up. Scope/deferrals: `docs/DIOKS_Tailors_MVP_Scope_Deferrals_and_V1.1.md`. Raw briefs: `docs/prd.txt`, `docs/srf.txt`, `docs/pcd.txt`.

## Run it

```bash
npm install
npm start          # Expo dev server — press w for web, or scan the QR with Expo Go
npm run web        # web only
npm run typecheck  # tsc --noEmit
npm test           # vitest (pure logic: dates, auth, subscription, trash)
npm run build:web  # production SPA export into dist/
npm run brand:icons # re-render icon/favicon/splash/PWA PNGs from assets/brand/mark.svg
```

On a real phone: `npm start`, then scan the QR code (same Wi-Fi).

> **Typed routes gotcha:** after adding or renaming a route file, run `npm start` once — Expo regenerates `.expo/types/router.d.ts`. Until then `npm run typecheck` reports valid new paths as type errors.

## What exists today (P0–P7, mock data)

Phase status, gate caveats and the next task live in `docs/DIOKS_FashionSuite_Design_and_Dev_Plan.md` (§7.1 + §7.0b). Summary: **P7 ✅ complete (gate met 26 Nov 2026)** — settings, paywall, referral, export, trash and the danger zone, with read-only enforced in the UI — plus the **client brand identity** of the same date (their emblem and landing reference: blended hero photo, reference tokens, icons and CTA geometry). Next: **P8 · Due engine, WhatsApp send + notifications**.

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
| Due tab grouped Overdue / Today / This week, overdue numerals | done — read-only until P8 nudges |
| Customers tab | done (P4): CRUD, soft delete + restore, E.164, duplicate warning |
| Projects tab + detail | done (P5): five filters, status machine enforced in the data layer, new/edit job, reopen, archive by year, attachments |
| Measurement compare | done (P6): changed-only diffs with unit-aware deltas, revert saves a new version with provenance |
| Templates | done (P6): list + editor — rename keeps the field id, custom fields (`custom_<slug>`), reorder, delete |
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


Reset the demo data at any time from a dev build with `resetMockDatabase()` (`src/data/mock/mockRepository.ts`).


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
    settings/     # business, preferences, referral, account hooks
    subscription/ # phase/read-only hooks + paywall copy
    whatsapp/     # token renderer, validation, hooks
  data/           # types, Repository contract, mock (seed v2), WhatsApp defaults
  lib/            # date, phone, units, subscription, trash, clipboard, navigation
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

- **Vercel**: build `npm run build:web`, output `dist` (rewrites in `vercel.json`).
- **Cloudflare Pages**: same build, output `dist` (`public/_redirects` handles the SPA fallback).
