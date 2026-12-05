# DIOKS FASHIONSUITE — UI/UX DESIGN & PHASED DEVELOPMENT PLAN

**Product:** DIOKS FashionSuite · **Company:** DIOKS TAILORS
**Document type:** Design Specification + Phased Build/Test Plan + Spec Audit
**Version:** 1.2 · **Date:** 5 December 2026
**Companions:** `prd.txt` (v1.0), `pcd.txt` (v1.0), `srf.txt` (v1.0, incomplete), `DIOKS_FashionSuite_Master_Build_Spec.md`, **`DIOKS_Tailors_MVP_Scope_Deferrals_and_V1.1.md`** (approved deferral register), **`CLIENT_FEEDBACK_R2_PLAN.md`** + **`R2_2_MEASUREMENTS_SPEC.md`** (the client-feedback round this document now absorbs — §7.0c)
**Execution rule of this document:** the client approves the **entire mock-data front end** before **any** backend wiring begins (Phase 10+). That approval is now conditional on the **R2 feedback round** (§7.0c), which re-opens the measurement model and the navigation *before* P10 — building Supabase first would mean writing the versioned schema and then migrating it.

> ### BUILD STATUS — last updated 5 December 2026
>
> | | |
> |---|---|
> | **Current phase** | **R2 round complete** — R2.1, R2.2a–f and R2.3 all shipped; **awaiting the client's walkthrough + re-signature** (`docs/P9_SIGNOFF.md`, script in `docs/P9_DEMO_SCRIPT.md`). Full record: §7.0c |
> | **Built** | P0–P8 ✅ (38 screens, due engine, WhatsApp sending, device reminders) · **R2.1** 5 quick wins · **R2.2** measurements per garment (catalogue, chooser, upsert entry, share, manager, body diagram) · **R2.3** More hub, bell feed, support, plan gate |
> | **Runs today** | `cd app && npm start` (Expo web + Expo Go). Mock data, 3 demo accounts |
> | **Verified** | `npm run typecheck` clean · `npm test` **258/258** (24 files) · `npm run build:web` exports |
> | **Removed in R2** | versioned measurements, the compare screen and engine, `templates` (organisation and screens), the "Units & template" onboarding step — all replaced by garments + the categories manager |
> | **Read next** | §7.0c (R2 scope, decisions, statuses) → §7.1 (per-gate status) → §7.0b (session log) |
>
> **Rule:** status is ticked in §7.1 and logged in §7.0b **in the same commit that passes a gate**. A new session must be able to resume from this file alone — no memory, no chat history.

---

## 0. EXECUTIVE SUMMARY — ANSWERS TO YOUR 9 QUESTIONS

| # | Your question | Short answer | Where |
|---|---|---|---|
| 1 | Is the Master Spec in order or does it need refinement? | **Architecture is right; it is not yet safe to build.** 6 P0 defects (mostly RLS/security), 1 missing feature (reminders), 1 scope-creep feature (referral credits), 1 technical mismatch (`web.output: "static"` + dynamic routes). Refined spec is in §9. | §1, §2, §9 |
| 2 | Working execution plan | 17 phases (P0–P16) with deliverables, exit gates, tests and day estimates. Front end to sign-off ≈ **6–8 weeks**; full MVP to pilot ≈ **11–15 weeks** (1 full-time dev). | §7 |
| 3 | Design UI/UX first with mock data, everything clickable | Correct order. A **mock data layer behind a repository interface** means Phase 10 swaps `mock` → `supabase` without touching screens. 44 screens specified with route, phase, states, mock dataset. | §5, §6, §7 |
| 4 | Reference design (`tcn-ikd-transport.vercel.app`) | Replicated: **430px centred phone shell**, `100dvh`, 14–16px gutters, 96px bottom padding for a fixed tab bar, 16–18px card radii, theme tokens, `viewport-fit=cover, user-scalable=no`. Re-skinned for a fashion/atelier brand. | §4 |
| 5 | Phone-sized app, not full screen | Hard design contract: content is **never** wider than 430px. Desktop/tablet = centred device frame on a warm backdrop; phone = full-bleed with safe areas. No desktop layout is designed. | §4.4 |
| 6 | Is the recommended stack perfect? | **Right spine, 6 corrections.** Expo SDK 58 + Expo Router + Supabase + Vercel is correct for one codebase → PWA + iOS + Android with offline needs. Corrections: SPA output mode, image API, notifications missing, RN Supabase client config, server-side money logic, tooling/tests. | §3 |
| 7 | Break into build/test phases | Every phase has a **build gate** and a **test gate**; backend phases add RLS negative tests and webhook replay tests. | §7, §8 |
| 8 | Gaps to bridge | 30 gaps in 3 severity bands (P0 build-blocking, P1 missing MVP behaviour, P2 scale/quality), each with a bridge decision and a phase. | §2 |
| 9 | Design + dev plan in one MD file | This file is that document. | whole file |

### 0.1 Verdict in one paragraph

The three source documents (PCD → PRD → SRS) are coherent and the Master Build Spec picks a pragmatic stack. What is missing is not vision — it is **security hardening, network/reminder reality, and sequencing discipline**. The most important sequencing change is the one you already asked for: **build the entire product against mock data, freeze the design, then wire Supabase once**. Doing it the other way round is what turns a "small measurement book" into 3× its estimate. Two hard truths to accept up front: (a) a tailor who currently uses a notebook will judge this app in the first 90 seconds, so **the measurement entry screen is the product**; (b) nothing running on the client can be trusted — every lockout, permission and money value must be enforced in Postgres, not in React.

**Update 5 December 2026 — the client has now used the demo, and the product got better for it (§7.0c).** The assumption this document made about measurement history — append-only versions per customer — was wrong for the trade: a tailor thinks in garments, not versions, so **one editable measurement per customer + garment** replaced it, and the category list became admin-maintained data. That is a change to the core table, so it is being finished **before P10** rather than migrated afterwards. The mock front end remains the right first investment: five of the client's thirteen requests were shipped in a day precisely because the data layer was swappable.

---

## 1. SPEC AUDIT — IS IT IN ORDER?

**Verdict: ~72% ready.** Architecture, feature set and deployment path are sound and consistent with the PRD. Six P0 issues must be fixed before Phase 10; this plan assumes they are.

### 1.1 What is genuinely strong (keep as-is)

| Area | Assessment |
|---|---|
| One codebase → PWA + iOS + Android | Correct for a small team; no duplicate native builds; the web demo accelerates client approval. |
| Supabase as backend | Correct: Postgres + Auth + Storage + RLS + Edge Functions + pg_cron covers every MVP need with no custom server. |
| `business_id` scoping on every table | Correct long-term; enables staff/apprentice logins in V2 without migrations. |
| ~~Measurement versioning (`is_current`, `version_number`)~~ | Judged right on 14 Nov 2026, **overturned by the client on 5 Dec 2026** (§7.0c): a tailor edits one measurement per garment instead of keeping versions. Kept here as history, not as guidance |
| `Completed` ≠ `Delivered` ≠ `Archived` | Matches the domain exactly (PRD §8.3/8.4). |
| Soft delete (`deleted_at`) | Correct for "I lost my phone" anxiety; enables a Recently Deleted bin. |
| Client-side image compression | Essential — it is the difference between 1 GB lasting 2 months or 2 years. |
| JSONB measurement fields | Correct: tailors rename/add/remove fields constantly; relational columns would mean a migration per change. |
| WhatsApp via `wa.me` deep links (not Meta Cloud API) | Correct MVP call: no approval friction, no per-message cost, customer needs no app. |
| Static hosting for the client shell | Cheap, fast, nothing to maintain. |

### 1.2 Defects that must be fixed

Severity: **P0** = build-blocking (security/data correctness) · **P1** = missing MVP behaviour · **P2** = scale/quality.

| ID | Sev | Defect in the Master Build Spec | Consequence if shipped | Fix |
|---|---|---|---|---|
| S-01 | **P0** | `business_profiles` RLS is `for all using (auth.uid() = user_id)` and that table holds `role` **and** `referral_credit_balance` | Any user can run `update business_profiles set role='admin'` or credit themselves ₦50,000 from the browser console. Privilege escalation + financial fraud. | Move `role` to `platform_admins` (no client write grant); move money to a ledger written only by Edge Functions. §9.1 |
| S-02 | **P0** | Subscription expiry is only a UI "renewal paywall" | The anon key is public; a lapsed user can still write to Postgres directly. PRD §10.4 lockout is unenforceable. | `subscription_is_active(business_id)` `SECURITY DEFINER`, required in every write policy's `with check`. §9.2 |
| S-03 | **P0** | No storage buckets and **no `storage.objects` RLS policies** in the migration | Photos are either public (PRD §10.3 breach) or uploads fail. | Private buckets + `{business_id}/{customer_id}/…` paths + 4 policies + signed URLs. §9.3 |
| S-04 | **P0** | No constraint preventing two `is_current = true` measurements per customer | History corrupts; "current measurement" becomes undefined; comparison screen shows garbage. | **Moot since R2.2** — one row per customer + category via a unique key, no `is_current` flag. §9.4 |
| S-05 | **P0** | `measurement_templates.fields_definition` is opaque JSONB with **no schema** and **no seeded standard template** | The template editor and measurement form cannot be built; PRD §7.1 unmet. | **Superseded by R2.2** — definitions are rows (`categories` + `category_fields`) and the 14-garment catalogue is seeded. §9.5 |
| S-06 | **P0** | Referral signup writes `referred_by_id` + a rewards row from the client; `referral_code` is `unique not null` with no generation strategy | Code-collision aborts signup; referral linkage is client-forgeable → free credits via fake signups. | `create_business_profile()` RPC only (retry, validate, write server-side). §9.6 |
| S-07 | P1 | **Reminders/notifications are absent from the spec**, yet PRD §8.4 (delivery reminders), §6.3 (celebrations) and MVP scope demand them | A core PRD promise is unbuilt, and "what's due today" is the #1 daily-return reason. | In-app due engine + `expo-notifications` local scheduling on native; web gets in-app + WhatsApp nudge. §9.7 |
| S-08 | P1 | `web.output: "static"` with dynamic routes (`/customers/[id]`) and auth | Static rendering emits one HTML file per route; dynamic routes 404 on refresh. A `_redirects` file does not fix `static` — it only matters for SPA output. | `web.output: "single"` + `public/index.html` + manifest + service worker. §3.2 C1 |
| S-09 | P1 | No payment implementation; only a passing mention of a "Paystack webhook" | The subscription lifecycle (trial → active → expired) has no source of truth; lockout can never be tested. | Paystack Plans + `verify-transaction` + signature-verified webhook + `payment_events` idempotency table. §9.8 |
| S-10 | P1 | Data export (PRD §10.5) is absent | A stated MVP/legal requirement is unmet. | Per-customer JSON + business-wide CSV ZIP via Edge Function. §9.9 |
| S-11 | P1 | Admin dashboard has no model beyond `role === 'admin'` | Contradicts PRD §12 ("admins must not read private customer data") — nothing prevents it. | Aggregate read-only views + admin Edge Function; admins have **no** RLS path to customers, measurements, projects or photos. §9.10 |
| S-12 | P1 | `customer_projects` stores only `design_photos text[]` | PRD §8.2 also wants saved WhatsApp messages/attachments; no captions, ordering, per-file deletion or file type. | `project_attachments` table (kind, caption, sort, storage_path); drop `design_photos` or keep as derived cache. |
| S-13 | P1 | No status history / audit trail | "Project status tracking" is one mutable column; no evidence that a job went Delivered→Archived, and no dispute record. | `project_status_events` append-only table written by trigger. |
| S-14 | P1 | No phone normalisation | `wa.me` needs international format; a customer saved as `0803…` yields a broken WhatsApp button — the app's most-used action. | Normalise to E.164 on input; store `phone_e164` + raw display value. |
| S-15 | P1 | Offline queue assumed but not designed | Duplicate records on retry, lost entries on conflict, silent data loss — the exact failure the product exists to prevent. | Outbox with client UUIDs + `upsert` idempotency + visible sync state. §9.12 |
| S-16 | P2 | No indexes, no `updated_at` triggers, no `search_path` hardening | Slow lists past ~500 customers; stale ordering; function search-path exposure. | §9.11 |
| S-17 | P2 | No analytics for PRD §14 success criteria | "80% of pilot users create a project within 10 minutes" is unmeasurable. | 12 privacy-safe funnel events (§8.6). |
| S-18 | P2 | No accessibility, performance or text-scaling requirements | Tailors work in bright workshops on older phones; contrast and 44px targets are not optional. | §8.4 budgets. |

### 1.3 Document-status conflicts to resolve

| Conflict | Detail | Recommendation |
|---|---|---|
| `srf.txt` is incomplete | Ends after **Section 1 (Introduction)**. Sections 2–6 (specific requirements, interfaces, data, constraints, acceptance criteria) do not exist. | Treat **this document + the hardened Master Spec** as working SRS v1.1. Do not write a separate SRS before design — it will be stale before the UI is approved. |
| Referral programme is in no source document | PRD/PCD/SRS never mention referrals, credits, Paystack or tiers. The Master Spec adds a single-tier credit referral system to the **MVP**. | Scope creep **with financial risk** (fraud, refunds, credit accounting, tax). Keep the `referral_code` column + "Share invite" button in MVP; **defer the credit ledger/payout logic to V1.1** unless explicitly funded. Scheduled as optional Phase 13B. |
| PRD §5.1 "Google sign-in may also be offered" | Shipping Google sign-in on iOS triggers Apple Guideline 4.8 → **Sign in with Apple** is also required. | MVP = email + password only. Add Google + Apple together in V1.1. Removes 2 auth paths, 2 QA matrices and 1 rejection risk. |
| PRD §6.3 "automated celebratory messages" | Impossible with `wa.me` links; automated sending requires the Meta WhatsApp Cloud API (business verification + per-message fees). | MVP = dashboard card + 1-tap pre-filled greeting (human sends). Reword PRD to "assisted", not "automated". |
| PRD §9.2 "open the tailor's WhatsApp **Business** app" | Neither OS lets an app force the Business variant; `whatsapp://` resolves to whichever app the user picks. | Document as a platform limitation. Use `https://wa.me/` (always works) and let the OS disambiguate. |
| PRD §10.6 "backup and recovery" | Supabase **Free** has no backups and **pauses projects after 1 week of inactivity** (verified on supabase.com/pricing, Nov 2026). | Move to **Pro ($25/mo)** before the pilot: daily backups (7-day retention), no pausing, 100 GB storage, 250 GB egress. Non-negotiable for a product promising "your records can never be lost". |

### 1.4 PRD → Master Spec coverage matrix (the audit answer)

| PRD ref | Requirement | Covered? | Note / action |
|---|---|---|---|
| §4 | Registration & login | ✅ | Supabase Auth. |
| §5.2 | Business profile (logo, WhatsApp, socials, reg. info) | ✅ | JSONB socials is fine. |
| §6.1–6.2 | Customer list, photo, search, profile + measurement/project sections | ✅ | Add duplicate-phone handling (G-16). |
| §6.3 | Birthday/anniversary reminders + celebrations | ⚠️ | Card + manual WhatsApp only; "automated" must be reworded. |
| §7.1 | **Standard** measurement template | ❌ | Not seeded; JSONB shape undefined (S-05). |
| §7.2 | Add/edit/rename/remove fields | ⚠️ | Stored, but editor UI + validation model undefined. |
| §7.3 | Measurement history & comparison | ⛔ | **Dropped on 5 Dec 2026** — the client chose one measurement per garment; history and compare are deleted (§7.0c) |
| §8.2 | Project info incl. saved WhatsApp messages/attachments | ⚠️ | `design_photos text[]` only (S-12). |
| §8.3–8.4 | Statuses, delivery confirmation, archive reminder | ✅ | Copy matches; needs a tested state machine. |
| §8.4 / §4 | **Delivery notifications and reminders** | ❌ | Entirely absent (S-07). |
| §9 | WhatsApp access & design sharing | ✅ | `wa.me` + `expo-sharing`; Business-app restriction documented. |
| §10.1 | Secure cloud storage | ⚠️ | No buckets/policies (S-03). |
| §10.2 | Account recovery across devices | ⚠️ | Needs native deep link + redirect allowlist (G-18). |
| §10.3 | Per-tailor privacy isolation | ⚠️ | RLS intent correct; role/credit columns break it (S-01). |
| §10.4 | Expiry locks access, **never** deletes data | ❌ | Client-side only (S-02). |
| §10.5 | Export + user-controlled deletion | ❌ | Export missing (S-10); delete is soft-only with no purge policy. |
| §10.6 | Backup & recovery | ⚠️ | Requires Supabase Pro before pilot. |
| §11 | Subscription, 14-day trial, future tiers | ⚠️ | Table only; no payment provider, no capability model for tiers. |
| §12 | Admin dashboard with restricted access | ❌ | No permission model; `role` self-escalation (S-01/S-11). |
| §14 | MVP success criteria measurable | ❌ | No analytics (S-17). |
| §15 | Cross-platform, security, performance, usability, maintainability | ⚠️ | Needs explicit budgets + device matrix (§8.4). |

**Score: 6 covered · 10 partial · 6 missing.** The six missing items are exactly the ones that make a demo look finished but fail a pilot — which is why Phases 9–15 exist.

---

## 2. GAP REGISTER — WHAT I WOULD BRIDGE, AND WHEN

30 gaps. "Bridge" is the decision taken in this plan; "Phase" is where it closes.

### 2.1 P0 — must close before any backend wiring

| ID | Gap | Bridge decision | Phase |
|---|---|---|---|
| G-01 | Admin escalation via `role` on a user-writable row | `platform_admins` table, service-role-only writes; admin UI gated by `is_platform_admin()` RPC | P10 |
| G-02 | Subscription gate only in the UI | SQL `subscription_is_active()` in every `with check`; paywall remains UX, not security | P10 |
| G-03 | Credit balance client-writable | `credit_ledger` append-only + `SECURITY DEFINER` balance function; zero client grants | P13B (if funded) |
| G-04 | Storage buckets & policies undefined | 2 private buckets (`customer-media`, `business-assets`), path `{business_id}/…`, signed URLs (1 h), 5 MB cap, MIME allowlist | P12 |
| G-05 | Multiple `is_current` measurements possible | **Closed by the R2 design change:** versions are gone; the unique key `(business_id, customer_id, category_id)` makes duplicates impossible, with no flag to keep in sync | R2.2 ✅ · P10 |
| G-06 | Template JSON shape undefined | `TemplateV1` schema (§9.5) + one zod validator shared by form and DB check | P6 / P10 |
| G-07 | Referral code race + forgeable linkage | `create_business_profile()` RPC: `DIOKS-XXXX` with collision retry ×5, referrer validated server-side | P10 |
| G-08 | Soft-deleted rows leaking into lists | Central `v_customers` / `v_projects` views (`deleted_at is null`) + restore RPC; all screens read views | P10 |

### 2.2 P1 — required for a truthful MVP

| ID | Gap | Bridge decision | Phase |
|---|---|---|---|
| G-09 | Reminders/notifications | In-app "Due" engine is the source of truth (works on web + native) + local notifications on native + badge; web shows an "install for alerts" hint | P8 |
| G-10 | Data export | Per-customer JSON + business-wide CSV set zipped by Edge Function, signed link | P15 |
| G-11 | Payments | Paystack: 1 Plan, hosted checkout, server-side verify + webhook; no client entitlement | P13 |
| G-12 | Admin model | Read-only aggregates only (users, revenue, trials ending, abuse flags). No PII access by policy | P14 |
| G-13 | Project attachments | `project_attachments` (photo / reference / voice_note / wa_screenshot), caption, sort, storage_path, soft delete | P5 / P11 |
| G-14 | Status history | `project_status_events` (from, to, by, at) via trigger; rendered as a timeline | P11 |
| G-15 | Phone normalisation | Normaliser → E.164, default region NG; display local format; `wa.me` uses E.164 digits only | P4 |
| G-16 | Duplicate customers | Warn on same E.164 inside the business; "open existing" in MVP, merge in V1.1 | P4 |
| G-17 | Analytics for success criteria | 12 funnel events → `app_events` table (privacy-safe, no PII) | P15 |
| G-18 | Password reset on native | Scheme `dioksfashionsuite://reset-password`, universal links, Supabase redirect allowlist, reset screen handles `token_hash` | P11 |
| G-19 | Offline conflicts | Client UUIDv7 PKs, idempotent `upsert`, outbox, `updated_at` guard, per-row sync chip | P12 |
| G-20 | Retention/purge | 30-day `purge_deleted_records()` via pg_cron; immediate purge option; export offered first | P15 |
| G-21 | SRS incomplete | This doc + hardened spec = SRS v1.1; PRD remains the "what/why" source | now |
| G-22 | Legal/compliance (NDPR) | Privacy/terms pages, explicit consent at signup, no card data stored, export/delete honoured | P9 / P15 |

### 2.3 P2 — quality and scale

| ID | Gap | Bridge decision | Phase |
|---|---|---|---|
| G-23 | Missing indexes | `business_id`, `(business_id, deleted_at)`, `(business_id, customer_id)` on `measurements`, `status`, `expected_delivery_date`, phone trigram | P10 |
| G-24 | No `updated_at` triggers | One `set_updated_at()` trigger on 6 tables | P10 |
| G-25 | Image lifecycle | 800px / 70% JPEG ≈ 110 KB, store `width`/`height`, orphan sweep on delete | P12 |
| G-26 | Accessibility | ≥4.5:1 contrast, 44×44 targets, dynamic type to 130%, labelled inputs, `accessibilityRole` | every phase |
| G-27 | No token/component contract | §4 is the contract: one `theme.ts`, one component per pattern | P1 |
| G-28 | No test strategy | §8 (unit, component, web E2E, RLS negative, device matrix) | P1+ |
| G-29 | No loading/empty/error states | Every list: skeleton, empty+CTA, error+retry, offline banner | every phase |
| G-30 | Timezone/locale | Store `timezone` per business, compute reminders locally, `en-NG`, `dd MMM yyyy`, ₦ formatting | P8 |

---

## 3. STACK VERIFICATION

### 3.1 Verdict

**The recommended stack is correct for this product — keep it, with 6 corrections.** It is the only mainstream option that gives you, from one codebase: a web PWA you can demo in week 1, real iOS/Android apps with camera + notifications + offline storage, and a Postgres backend whose row-level security satisfies "no tailor can see another tailor's customers" *in the database*, not in the UI.

Versions verified against npm/docs on 14 Nov 2026:

| Layer | Package / service | Verified version | Verdict |
|---|---|---|---|
| Runtime | Node.js | 24.11.0 locally (Expo 58 requires ^22.13 ‖ ^24.3 ‖ ≥26) | ✅ compatible |
| App framework | `expo` (SDK 58) | 58.0.25 | ✅ |
| Navigation | `expo-router` | 58.0.31 | ✅ |
| UI engine | `react-native` / `react` | 0.88.1 / 19.3.0 | ✅ |
| Web target | `react-native-web` | 0.21.x | ✅ |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions, pg_cron) | hosted | ✅ |
| Client SDK | `@supabase/supabase-js` + `react-native-url-polyfill` + AsyncStorage adapter | latest 2.x | ✅ with C4 |
| Server state | `@tanstack/react-query` + persist-client + AsyncStorage persister | v5 | ✅ (use the persist package, not hand-rolled caching) |
| Images | `expo-image`, `expo-image-manipulator` | ~58.0.16 | ✅ with C2 |
| Lists | `@shopify/flash-list` | Expo-supported | ✅ for 500+ customers |
| Notifications | `expo-notifications` | ~58.1.9 | ✅ added (C3) |
| Hosting | Vercel previews → Cloudflare Pages optional | — | ✅ |
| Builds | EAS Build / Submit | — | ✅ |
| Errors | `@sentry/react-native` | latest | ✅ add in P1 |

### 3.2 The six corrections

**C1 — `web.output` must be `"single"`, not `"static"`.**
`static` pre-renders one HTML file per route; `/customers/[id]` cannot exist at build time, and auth screens should not be pre-rendered. `single` emits an SPA shell with client-side routing — what an authenticated app needs.

```json
{
  "expo": {
    "name": "DIOKS FashionSuite",
    "slug": "dioks-fashionsuite",
    "scheme": "dioksfashionsuite",
    "orientation": "portrait",
    "userInterfaceStyle": "light",
    "web": { "bundler": "metro", "output": "single", "favicon": "./assets/favicon.png" },
    "plugins": ["expo-router", "expo-notifications", "expo-font"]
  }
}
```
For `single`: Vercel `rewrites: [{ "source": "/(.*)", "destination": "/index.html" }]`; Cloudflare Pages `_redirects` → `/*  /index.html  200`. The PWA manifest and service worker are **manual** in Expo (only the favicon is automatic): `public/manifest.webmanifest`, `public/icons/192.png|512.png|maskable.png`, linked from `public/index.html` (created with `npx expo customize public/index.html`), and `npx workbox-cli generateSW` in the build script. Source: Expo docs → *Progressive web apps* (verified 14 Nov 2026).

**C2 — `expo-image-manipulator` uses the new context API.** `manipulateAsync` is deprecated in SDK 58:

```ts
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export async function compressForUpload(uri: string, maxWidth = 800) {
  const ctx = ImageManipulator.manipulate(uri);
  ctx.resize({ width: maxWidth });            // height auto-preserved
  const image = await ctx.renderAsync();
  return image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
}
```
Never upload the raw camera file (2–5 MB). Budget **≤120 KB/photo** — that is what makes 1 GB last ~9,000 photos and makes Supabase Pro's 100 GB effectively unlimited for this market.

**C3 — notifications must be added to the spec.** `expo-notifications` local scheduling works in Expo Go; **remote push on Android needs a development build since SDK 53**, so the MVP deliberately uses **local** scheduled notifications (no push server — also more reliable in poor networks):

```ts
await Notifications.scheduleNotificationAsync({
  content: { title: 'Delivery tomorrow', body: 'Adaeze Couture — Wedding gown', data: { projectId } },
  trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: dueAt },
});
```
Platform truths to design around: (a) iOS caps pending scheduled notifications (~64) → schedule only the nearest 20 and re-schedule on app open; (b) **installed PWAs on iOS cannot schedule notifications**, and web push needs iOS 16.4+ *and* home-screen installation → the **in-app "Due today" list is the source of truth on web**, notifications are an enhancement.

**C4 — the Supabase client needs explicit React Native config.** Per Supabase's RN quickstart: URL polyfill, AsyncStorage storage adapter, `detectSessionInUrl: false` on native, AppState-driven refresh:

```ts
import 'react-native-url-polyfill/auto';
export const supabase = createClient(url, anonKey, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
AppState.addEventListener('change', (s) =>
  s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh());
```
Use `getClaims()` to validate the session instead of trusting a locally decoded JWT.

**C5 — money and entitlements never run on the client.** Paystack verification, the webhook, the credit ledger, subscription state and export quota live in **Edge Functions** (service role). Postgres enforces the outcome via RLS. The app only displays state and requests actions.

**C6 — tooling that keeps 17 phases from rotting:** TypeScript `strict`, Expo ESLint config, Prettier, `jest-expo` + `@testing-library/react-native` (components), Vitest (pure logic: units, dates, phone, status machine), **Playwright** web E2E smoke on every PR, EAS development builds for device testing, Sentry for error visibility. Maestro optional once store builds exist.

### 3.3 Running-cost model (verified pricing, Nov 2026)

| Item | Cost | When |
|---|---|---|
| Supabase **Free** | $0 — 500 MB DB, 1 GB storage, 5 GB egress, 50k MAU, **2 projects**, **paused after 1 week idle**, no backups | Development only |
| Supabase **Pro** | **$25/mo** — 8 GB disk, 100 GB storage, 250 GB egress, 100k MAU, daily backups (7 days) | **Before pilot — mandatory** (G-04/PRD §10.6) |
| Vercel Hobby / Cloudflare Pages Free | $0 | Dev + pilot web |
| EAS Build | Free tier limited; paid from ~$19–99/mo | Store builds (P16) |
| Apple Developer Program | $99/yr | iOS submission |
| Google Play Console | $25 one-time | Android submission |
| Paystack | ~1.5% + ₦100 (local), no monthly fee | P13 |
| Domain | ~$12/yr | P16 |

Sizing math: 100 tailors × 150 customers × 2 photos × 110 KB ≈ 3.3 GB → comfortably inside Pro. At 1,000 tailors ≈ 33 GB → still Pro, with egress the real variable (list thumbnails must be cached and sized).

### 3.4 Alternatives considered and rejected

| Alternative | Why rejected |
|---|---|
| Next.js + Capacitor | Best web DX, but native camera/notifications/offline are bolt-ons; two environments to debug; worse native feel for a store app. |
| Flutter | Excellent UI control, but no code sharing with a web marketing site you can iterate in hours, and it would restart the entire design phase. |
| Bare React Native (no Expo) | Slower to first demo; you would hand-build navigation, fonts, image picking, builds. |
| Firebase | Weaker relational queries/reporting, and per-document security rules cannot express "business + subscription active" as cleanly as SQL + RLS. |
| Custom Node/Nest API + Postgres | Extra service to deploy, secure, monitor and pay for; duplicates what Supabase provides at MVP scale. |
| NativeWind / Tailwind on RN | Adds a build-config dependency and version coupling for zero MVP gain; a typed token object + `StyleSheet` gives exact control of the 430px shell. Revisit only if the team prefers Tailwind syntax. |

### 3.5 Deliberately **not** in MVP (prevents phase drift)

Google/Apple sign-in · referral credit payouts · Meta WhatsApp Cloud API · **SMS gateway (V1.1 paid add-on)** · **server push notifications (V1.1)** · real-time chat/collaboration (**in-app chat = V3**) · invoice/accounting (V2) · inventory (V2) · **income tracker (V2)** · **community / tailors-by-address (V1.1 spec first)** · **catalog of work photos (V2)** · **bulk entry for large orders (V2)** · multi-staff seats (V1.1) · PDF invoices · tablet/desktop layouts · dark mode (tokens prepared, not shipped) · i18n beyond `en-NG`. The R2 round added the last four to this list and ships **placeholders** for three of them so the intent is visible in the demo (§7.0c). Full register with reasons and reinstatement costs: `DIOKS_Tailors_MVP_Scope_Deferrals_and_V1.1.md`.

---

## 4. DESIGN SYSTEM — THE CONTRACT

### 4.1 Direction

**"Atelier, not admin panel."** The reference site (`tcn-ikd-transport`) gives the mechanics: a single 430px column, warm neutral canvas, calm cards, a fixed tab bar, no chrome, no clutter. DIOKS takes that skeleton and adds the emotional layer a fashion professional expects: the client's green identity, a warm ivory canvas, generous display type, pill actions with line icons, and a blended hero photograph treated as the hero (customer portraits and design references are the content, not decoration).

**Identity — 26 November 2026.** The client supplied the emblem (rounded green frame, serif D, two leaves, a dressmaker's mannequin and a measuring tape) and a full-page reference (`C:\diosktest\index.html`) built on it. That reference is the source of this palette, the hero-photo treatment, the icon set and the CTA geometry; §4.2 records its tokens. Because every screen reads `theme/tokens.ts` and none carries its own hex, the re-skin touched the token file plus three components (emblem, hero backdrop, button) — the rest of the app inherited it.


Five rules that decide every screen:

1. **One column, 430px, always.** No table layouts, no sidebars, no desktop view.
2. **One primary action per screen**, bottom-anchored, 52px tall, thumb-reachable.
3. **Numbers are typography.** Measurements use tabular numerals, large, with the unit as a quiet suffix — never inside the input.
4. **Every list has a face.** Avatar or silhouette initials; a customer list without photos must still look human.
5. **The 90-second test.** A tailor must be able to add a customer, enter 6 measurements and create a project in under 90 seconds on first use, with one hand.

### 4.2 Colour tokens

Light theme only for MVP; tokens are structured so a `dark` map can be added in V1.1 without touching components.

| Token | Hex | Use | Contrast note |
|---|---|---|---|
| `canvas` | `#F8F7F2` | App background (tailoring ivory) | — |
| `canvasDeep` | `#F1EFE6` | Lower gradient band, sticky footers | — |
| `surface` | `#FFFFFF` | Cards, sheets, inputs | — |
| `surfaceMuted` | `#F4F2EA` | Section headers, chips, skeletons | — |
| `surfaceRaised` | `#FAF9F5` | Feature card on the landing | — |
| `sage` | `#E6ECE4` | Avatar discs on the landing | — |
| `border` | `#ECEBE4` | Card borders, column dividers | — |
| `borderStrong` | `#DCDAD0` | Inputs, trust-row rules | — |
| `ink` | `#141A15` | Primary text | 16.5:1 on canvas ✅ |
| `inkMuted` | `#4A554C` | Secondary text, lede | 7.3:1 ✅ |
| `inkSubtle` | `#5F6A60` | Captions, timestamps | 5.3:1 ✅ |
| `primary` | `#0C7A1B` | Logo green: CTAs, links, active tab, icons | 5.5:1 with white · 5.1:1 on canvas ✅ |
| `primaryPressed` | `#096315` | Pressed state | ✅ |
| `primaryDeep` | `#16301B` | Forest ink: headlines, tab bar, feature disc | 13.3:1 with ivory ✅ |
| `primarySoft` | `#E5F3E6` | Mint pills/badges (`IN`, benefit numbers) | — |
| `primaryTint` | `#F1F8F1` | Quietest brand wash | — |
| `gold` | `#C8A15A` | **Decorative only** (settings card hairline) | 2.4:1 — never for text |
| `success` / `soft` | `#1F7A5C` / `#E8F3EE` | Completed, paid, saved | 5.0:1 ✅ |
| `warning` / `soft` | `#8F540B` / `#FBF0E2` | Due soon, trial ending | 5.4:1 ✅ |
| `danger` / `soft` | `#B3261E` / `#FCECEA` | Destructive, overdue, expired | 6.2:1 ✅ |
| `info` / `soft` | `#2F5DA8` / `#EAF0FA` | In progress, tips | 5.3:1 ✅ |
| `violet` | `#4B3FA0` | Delivered (distinct from Completed) | 6.7:1 ✅ |
| `online` | `#32D74B` | Presence dot (`IN` pill, home greeting) | decorative dot only |
| `whatsapp` | `#25D366` | WhatsApp glyph/accent | decorative |
| `whatsappDeep` | `#128C7E` | WhatsApp **button fill** (white text passes) | 4.9:1 ✅ |

Project status → colour mapping (single source of truth in `theme.ts`):

| Status | Pill fg / bg | Label |
|---|---|---|
| `pending` | `#B4690E` / `#FBF0E2` | Pending |
| `in_progress` | `#2F5DA8` / `#EAF0FA` | In progress |
| `completed` | `#1F7A5C` / `#E8F3EE` | Completed |
| `delivered` | `#4B3FA0` / `#EFEDFA` | Delivered |
| `archived` | `#6B625B` / `#F3EEE8` | Archived |
| **overdue** (derived) | `#B3261E` / `#FCECEA` | Overdue |

### 4.3 Typography, spacing, shape, motion

**Fonts** (both SIL Open Font License, self-hosted via `expo-font`):
- UI + app: **Plus Jakarta Sans** (400/500/600/700) — geometric, friendly, excellent numerals.
- Landing/marketing only: **Fraunces** (600) for the wordmark and hero, optional.
- Measurement values: same font with `fontVariant: ['tabular-nums']`, size 22–28, weight 600.

**Type scale** (size / line-height / weight):

| Token | Size | LH | Weight | Use |
|---|---|---|---|---|
| `display` | 34 | 40 | 700 | Landing hero |
| `h1` | 28 | 34 | 700 | Screen titles ("Customers") |
| `h2` | 22 | 28 | 600 | Section titles |
| `h3` | 18 | 24 | 600 | Card titles |
| `bodyLg` | 16 | 24 | 400 | Inputs, primary body |
| `body` | 15 | 22 | 400 | Default |
| `label` | 13 | 18 | 600 | Field labels, tab labels |
| `caption` | 12 | 16 | 500 | Meta, counts |
| `micro` | 11 | 14 | 600 | Pills (uppercase, +0.4 tracking) |

**Spacing** (4-point): `2, 4, 8, 12, 16, 20, 24, 32, 40, 48`. Screen gutter **16** (14 at ≤360px width), card padding **16**, section gap **24**, list-row height **72**, tab bar **64 + safe area**.

**Radius:** `xs 8` chips · `sm 10` inputs · `md 14` buttons · `lg 18` cards · `xl 24` sheets · `full 999` avatars/pills.
**Elevation:** `e0` none · `e1` `shadowOpacity .06, radius 12, y 2` · `e2` `.10, radius 20, y 8` · `e3` sheets `.18, radius 28, y -4`.
**Motion:** `fast 120ms` (press) · `base 180ms` (tab, fade) · `slow 240ms` (sheet, page). Easing `ease-out`. Press = scale `.98` + opacity `.92`. Always respect `AccessibilityInfo.isReduceMotionEnabled`.

### 4.4 The phone-shell contract (requirement #5, made exact)

Measured from the reference implementation (`tcn-ikd-transport`): `.app { max-width:430px; min-height:100dvh; margin:0 auto; padding:14px 14px 96px }` with `viewport-fit=cover, user-scalable=no`. DIOKS adopts the same numbers and adds safe-area handling.

| Rule | Value |
|---|---|
| Content max width | **430px** (never exceeded, on any device) |
| Phone (<480px) | Full-bleed, edge-to-edge; `100dvh`; horizontal padding 16 (14 at ≤360px) |
| Desktop/tablet (≥480px) | Centred frame, radius 28, 1px `#E2D9CE` border, `e2` shadow, height `min(100dvh − 48, 932)`, page backdrop `#EDE7DF` |
| Bottom padding for tab bar | `64 + safeArea.bottom + 16` (= 96 baseline) |
| Top padding | `safeArea.top + 8` on phones; header 56px tall |
| Viewport meta | `width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover, user-scalable=no` |
| Scrolling | Vertical only; `overscroll-behavior: none` on web; no horizontal `ScrollView` except image carousels |
| Keyboard | `KeyboardAvoidingView` (padding/iOS, height/Android); sticky CTA rides above the keyboard |
| Store/native | No frame; full screen with safe areas; status bar `dark` on light canvas |

```tsx
// src/components/layout/AppFrame.tsx
const MAX_W = 430;
const FRAME_RADIUS = 28;

export function AppFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const framed = Platform.OS === 'web' && width >= 480;
  return (
    <View style={[s.page, framed && s.pageDesktop]}>
      <View style={[s.app, framed && { height: Math.min(height - 48, 932) }, framed && s.frame]}>
        {children}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  pageDesktop: { backgroundColor: colors.backdrop, alignItems: 'center', justifyContent: 'center' },
  app: { width: '100%', maxWidth: MAX_W, flex: 1, alignSelf: 'center', backgroundColor: colors.canvas, overflow: 'hidden' },
  frame: { borderRadius: FRAME_RADIUS, borderWidth: 1, borderColor: '#E2D9CE', ...shadows.e2 },
});
```

`public/index.html` (via `npx expo customize public/index.html`) must set the viewport meta, `<link rel="manifest" href="/manifest.webmanifest">`, `body { margin:0; background:#EDE7DF; overscroll-behavior:none }`, and disable input zoom (`maximum-scale=1`).

### 4.5 Component inventory (build once, reuse everywhere)

| Component | Variants / rules |
|---|---|
| `AppFrame` | Phone shell; wraps every route (including landing) |
| `Screen` | Safe-area + scroll container + optional sticky footer CTA |
| `AppHeader` | `large` (title 28 + subtitle), `compact` (back + title 18 + actions) |
| `TabBar` | 5 items, 64px + inset, active = primary icon + label, 1.5px top border, translucent surface |
| `Button` | `primary` (wine, 52px), `secondary` (surface + border), `ghost`, `danger`, `whatsapp`; loading spinner replaces label; `disabled` at 40% |
| `IconButton` | 44×44 minimum, 2px press feedback, always has `accessibilityLabel` |
| `Field` | Label (13/600) + input + helper/error; error text `danger`; focused border 1.5px `primary` |
| `MeasurementInput` | Numeric, decimal pad, fraction chips `+¼ +½ +¾`, unit suffix, "last: 34½" ghost, tabular numerals |
| `Avatar` | Photo or initials on `primarySoft`; sizes 32/40/56/96; ring for "due" |
| `Card` | `surface`, radius 18, border `border`, padding 16, optional press state |
| `ListItem` | 72px row: avatar → title/subtitle → value/chevron |
| `StatusPill` | Uppercase micro, soft bg + solid fg from status map |
| `SegmentedTabs` | 2–4 segments, 44px, sliding underline (customer profile: Measurements / Projects / Details) |
| `SearchBar` | 48px, leading icon, clear button, debounced 250ms |
| `Sheet` | Bottom sheet, radius 24 top, grabber, `e3`, max 90% height |
| `ConfirmDialog` | Title, body, cancel + destructive/primary; used for Delivered and Delete |
| `Toast` | Bottom above tab bar, 2.5s, undo action where relevant |
| `EmptyState` | Illustration glyph + one-line reason + primary CTA |
| `Skeleton` | Shimmer blocks matching final layout (lists, detail, dashboard) |
| `OfflineBanner` | `warningSoft`, "Offline — changes will sync", persistent until online |
| `SyncChip` | Per-row `pending`/`failed` state for outbox records |
| `PhotoGrid` | 3-up, square, `expo-image` with blurhash + compression badge |
| `ReminderRow` | Type icon, customer/project, due date, WhatsApp nudge button |
| `PaywallCard` | Plan, price, trial state, renew CTA, "your data is safe" reassurance |

### 4.6 Interaction patterns (non-negotiable behaviours)

**Navigation.** Five tabs: **Home · Customers · Projects · Due · Settings**. Create flows (`new customer`, `new project`, `new measurement`) open as **modals**, never tabs. Every modal has a close affordance and an unsaved-changes guard. Max depth: tab → detail → edit (3). Back returns to the previous scroll position.

**Status machine** (enforced identically in UI and DB trigger):

```
pending → in_progress → completed → delivered → archived
completed → in_progress        (allowed: rework)
delivered → archived           (only after confirmation + reminder)
```

- `Completed` and `Delivered` are **separate actions**; never a single "Done" button.
- **Mark delivered** → `ConfirmDialog`: "Mark as delivered? This does not archive the job." → on confirm, set `delivered`, then toast **"Delivered. Archive when you've handed it over."** with an `Archive` action. Archiving is always manual (PRD §8.4).
- Archiving requires a second confirmation; archived jobs stay reachable under the customer profile's Archived tab.

**Measurement entry — the hero screen.** This screen decides adoption, so it is specified fully (rewritten by R2.2b):

1. Header: customer name + avatar, the **garment and its gender** ("Suit (two-piece) · male"), unit toggle `in | cm`, and a **body-diagram** button (R2.2f).
2. Progress `12 of 14 filled`; fields grouped by the category's `group` (Upper body / Lower body / Lengths / Custom).
3. Each row: label, `MeasurementInput` with decimal keypad, fraction chips, and a grey ghost of the **last value saved for this garment** — tapping the ghost fills it ("same as last time").
4. Sticky footer: **Save** (primary) + **Save draft** (ghost). Drafts persist locally.
5. Saving is an **upsert** — one row per customer + garment, corrected in place. Toast: "Saved · Suit (two-piece) · 3 Dec".
6. There is no version history and no compare screen (both deleted by client feedback). A quiet **Clear this category** sits at the bottom behind a confirmation; an archived field keeps its value but leaves the form.
7. Empty state: "Not measured yet" with the garment's field count. Opened without a `category` → the **chooser** comes first.

**Forms.** One column, 16px gaps, label above input, helper text where unit/format matters. Validate on blur, not per keystroke. Errors inline in `danger`, announced via `accessibilityLiveRegion`. Sticky primary CTA, disabled until required fields are valid; on failure scroll to the first invalid field. Auto-save drafts on measurement and project forms.

**WhatsApp actions.** One reusable `openWhatsApp(phoneE164, template)`; templates are user-editable in Settings. Defaults: `fitting_ready`, `order_completed`, `delivery_reminder`, `birthday`, `anniversary`, `payment_reminder`. Always show a preview sheet first — once WhatsApp opens, the user sends it and it cannot be recalled.

**Search.** Debounced 250ms across name + normalised phone + project name; recent searches local; no results → "Add '<query>' as a customer".

**Offline.** Banner below the header, queued rows show `SyncChip`, measurement forms work fully offline with local drafts. Never block the UI on the network; never spin for >400ms without a skeleton.

**Paywall (expired).** Full-height, non-dismissible on any create/edit route: "Your subscription ended on 12 Nov 2026. Your records are safe and untouched." → **Renew** (primary) / **View records (read-only)** (secondary). Read-only mode hides all create/edit controls. UX only — the database enforces it (G-02).

### 4.7 Accessibility and text scaling

| Requirement | Rule |
|---|---|
| Touch targets | ≥44×44 (iOS) / 48×48 (Android); tab items 64px tall |
| Contrast | Body ≥4.5:1, large text ≥3:1 — palette pre-checked |
| Dynamic type | Layout survives 130% scaling; no fixed-height text containers; 2-line labels allowed |
| Labels | Every input has a visible label; every icon-only control has `accessibilityLabel` |
| Focus order | Logical top-to-bottom; modals trap focus and restore it on close |
| Motion | Honour reduce-motion; nothing longer than 240ms |
| Colour as signal | Status is never colour-only — pills always include text |
| Errors | Announced via live region and physically adjacent to the field |

---

## 5. INFORMATION ARCHITECTURE — EVERY SCREEN

### 5.1 Route map (Expo Router file structure)

```
src/app/
  _layout.tsx                      # providers: SafeArea, QueryClient, Theme, Auth, Toast
  index.tsx                        # boot redirect: session? onboarding? subscription?
  (public)/
    index.tsx                      # LANDING (marketing, inside the phone shell)
    pricing.tsx  legal/[doc].tsx   # privacy | terms | data-policy
  (auth)/
    login.tsx  register.tsx  forgot-password.tsx  reset-password.tsx  verify-email.tsx
  (onboarding)/
    welcome.tsx  business.tsx  unit-and-template.tsx  referral.tsx  done.tsx
  (app)/
    _layout.tsx                    # auth + onboarding + subscription guards + TabBar
    (tabs)/
      index.tsx                    # HOME dashboard (compact header + bell, R2.3)
      customers.tsx  projects.tsx  due.tsx  more.tsx   # 5th tab is MORE (R2.3); Settings lives inside it
    notifications.tsx  support.tsx                     # R2.3: bell feed, FAQ + WhatsApp support
    customers/
      new.tsx  [id]/index.tsx  [id]/edit.tsx
      [id]/measurements/new.tsx                        # ?category=<id> — compare.tsx deleted (R2.2c)
      [id]/projects/new.tsx
    projects/
      [id]/index.tsx  [id]/edit.tsx  [id]/attachments.tsx
    settings/
      index.tsx  business.tsx  preferences.tsx  whatsapp-templates.tsx
      categories/index.tsx  categories/[id].tsx        # replaces templates/ (R2.2e)
    settings/
      business.tsx  preferences.tsx  whatsapp-templates.tsx
      subscription.tsx  referral.tsx  export.tsx  danger.tsx
    trash.tsx  paywall.tsx  archived.tsx
  (admin)/
    _layout.tsx  index.tsx  users.tsx  subscriptions.tsx
```

**Guards (`(app)/_layout.tsx`):** no session → `/(auth)/login`; session without `business_profile` → `/(onboarding)/welcome`; subscription `expired` → `/paywall` (read-only routes excepted); a `platform_admins` row shows the admin entry. Guards are convenience only — Postgres remains the authority.

### 5.2 Screen inventory (44 screens)

Columns: **P** = phase where it is built in the mock build · **States** = required variants.

| # | Screen | Route | P | Key content & actions | States |
|---|---|---|---|---|---|
| 1 | **Landing** | `/(public)` | 2 | Phone-shell hero: wordmark, "Your measurement book can't get lost", 3 benefits, scroll strip of 3 app screenshots, WhatsApp/demo CTA, "Free for 14 days", install hint, footer links | default, installed-PWA, reduced-motion |
| 2 | Pricing | `/(public)/pricing` | 2 | One plan card, ₦/month, 8 inclusion bullets, trial explanation, 4 FAQs, CTA to register | default |
| 3 | Legal | `/(public)/legal/[doc]` | 9 | Privacy, terms, data policy (NDPR-aligned) | loading, default |
| 4 | **Login** | `/(auth)/login` | 2 | Email, password (show/hide), **Sign in**, Forgot password, "New here? Create account" | idle, invalid, loading, wrong-creds, locked-out |
| 5 | **Register** | `/(auth)/register` | 2 | Name, email, password + strength, consent checkbox, optional referral code, **Create account** | idle, weak-password, email-taken, loading, consent-required |
| 6 | Forgot password | `/(auth)/forgot-password` | 2 | Email → "Check your inbox" | idle, sent, rate-limited |
| 7 | Reset password | `/(auth)/reset-password` | 2 | New + confirm password; handles deep-link token | valid-token, expired-token, success |
| 8 | Verify email | `/(auth)/verify-email` | 2 | Instruction, resend (60s cooldown) | waiting, resent, verified |
| 9 | Onboarding welcome | `/(onboarding)/welcome` | 3 | 3-slide value carousel, skip | default |
| 10 | **Business profile** | `/(onboarding)/business` | 3 | Brand name*, WhatsApp*, phone, email, logo (compress preview), address, socials, registration info (optional) | idle, uploading, error, saved |
| 11 | Units only | `/(onboarding)/unit-and-template` | 3 → R2.2c | `inches`/`cm`. The starter-template picker is **removed**: garments come from the platform catalogue, so there is nothing to choose at signup | default |
| 12 | Referral | `/(onboarding)/referral` | 3 | "Were you invited?" code (validated live) or show own code | valid, invalid, skipped |
| 13 | Done / tour | `/(onboarding)/done` | 3 | "You're set" + 3 coach marks pointing at tabs | default |
| 14 | **Home dashboard** | `/(app)/(tabs)` | 3 | Greeting + avatar; trial banner; 4 stat tiles; **Due today** (3); **Celebrations this week**; recent customers; primary CTA "New customer" | loading skeleton, first-run empty, populated, offline, trial-ending, expired-banner |
| 15 | **Customers** | `/(app)/(tabs)/customers` | 4 | Search, A–Z sections, 72px rows (avatar, name, phone, active jobs) | loading, empty, no-results, populated, 500+ rows |
| 16 | **Projects** | `/(app)/(tabs)/projects` | 5 · R2.1 | Scrollable filter chips — **Active · Pending · In progress · Overdue · Completed · Delivered · Archived · All** — sorted by expected delivery, overdue highlighted, count per chip | loading, empty per filter, populated |
| 17 | **Due** | `/(app)/(tabs)/due` | 8 | Overdue / Today / This week; deliveries, follow-ups, celebrations; 1-tap WhatsApp nudge | loading, all-clear, notifications-denied, populated |
| 18 | Settings hub | `/(app)/(tabs)/settings` | 7 | Business card, section list, subscription pill, version, sign out | default, expired |
| 19 | **New customer** | `/(app)/customers/new` | 4 · R2.1 | Name*, phone* (E.164 preview), WhatsApp, email, gender, **birthday month + day (`MM-DD`, no year)**, **anniversary month + day**, photo, notes; "Add measurements next" toggle | idle, duplicate-phone warning, saving, offline-queued |
| 20 | **Customer profile** | `/(app)/customers/[id]` | 4 · R2.1/R2.2b | Photo, name, phone, WhatsApp + call buttons; action pills (**New Job (Project)**, **Measure**, **Share measurements**, Edit); SegmentedTabs: **Measurements** (one row per garment) / **Projects** (rows open the job) / Details | loading, no-measurements, no-projects, deleted (restore) |
| 21 | Edit customer | `/(app)/customers/[id]/edit` | 4 | Prefilled form; Delete (soft) at the bottom in `danger` | idle, saving, confirm-delete |
| 22 | **Measurements by category** | `/(app)/customers/[id]` (segment) | 4 → R2.2b | One row per garment: *"Suit · 12 fields · 3 Dec"* or *"Not taken"*, tap to open the entry form; **Measure** opens the category chooser; **Share measurements**; a quiet **Clear this category** with confirmation | loading, none taken, some taken, all taken |
| 23 | **Measurement entry** | `/(app)/customers/[id]/measurements/new?category=<id>` | 4 → R2.2b | Header shows the **garment + gender**; grouped fields for that category (fraction chips, ghost last-values, progress, unit toggle); sticky **Save** = upsert | no `category` → chooser first, draft-restored, invalid, saving, offline-queued |
| 24 | ~~Compare versions~~ | — | 6 → **deleted R2.2c** | **Deleted by client feedback** — there is no versioning, so there is nothing to compare. Its engine and 13 tests go with it | — |
| 25 | **New Job (Project)** | `/(app)/customers/[id]/projects/new` | 5 · R2.1 | Name*, **date received*** (defaults to today, editable) ≤ **proposed start** ≤ **due***, linked measurement (the garment card, optional), job description, instructions, notes, photos (compress), status defaults `pending` | idle, no-measurement-linked warning, date-order error, saving |
| 26 | **Project detail** | `/(app)/projects/[id]` | 5 | Status pill + timeline, dates (received / expected / collection), customer strip with WhatsApp, measurements summary (tap → full), description, notes, attachments grid, primary action that matches current status | loading, overdue, completed, delivered, archived |
| 27 | Edit project | `/(app)/projects/[id]/edit` | 5 | Prefilled; cannot change customer; delete (soft) | idle, saving |
| 28 | Status transition sheet | `/(app)/projects/[id]` (sheet) | 5 | Contextual next-step buttons + confirmation for Delivered + archive reminder | idle, confirming, success |
| 29 | Attachments | `/(app)/projects/[id]/attachments` | 5 | Grid + add (camera / library / file), caption, save-from-WhatsApp screenshot, delete one | empty, uploading, failed-retry |
| 30 | Archived projects | `/(app)/archived` | 5 | Archived only, grouped by year, search, "reopen" (admin-free, user action) | empty, populated |
| 31 | **Categories (Settings)** | `/(app)/settings/categories` | 6 → R2.2e | Two sections: **Standard** (admin-owned, lock icon, read-only) and **Yours** (add / rename / reorder / archive fields; add a garment with a name + gender) | empty, populated, archived |
| 32 | **Category editor** | `/(app)/settings/categories/[id]` | 6 → R2.2e | One garment's fields: add (label/group/type/unit/required/body anchor), rename (`id` never moves), reorder, archive a field that already holds values | dirty, validation-error, saving |
| 33 | Business profile (settings) | `/(app)/settings/business` | 7 | Same fields as onboarding + logo replace | idle, saving |
| 34 | Preferences | `/(app)/settings/preferences` | 7 | Units, default template, notification permission + time-of-day for reminders, theme (light only, disabled) | default, permission-denied |
| 35 | WhatsApp templates | `/(app)/settings/whatsapp-templates` | 7 | List of 6 templates, edit message with `{{name}} {{project}} {{date}}` tokens, preview | default, saved |
| 36 | Subscription | `/(app)/settings/subscription` | 7 → 13 | Plan, status, trial days left, renewal date, history, **Renew**, restore purchase note | trialing, active, expired, cancelled, processing, failed |
| 37 | Referral | `/(app)/settings/referral` | 7 → 13B | Own code, copy, share via WhatsApp, friends joined, credit balance, "how it works" | default, no-referrals, credit-available |
| 38 | Export data | `/(app)/settings/export` | 7 → 15 | Choose scope (all / one customer), format (CSV / JSON), "we'll email a link" | idle, preparing, ready, failed |
| 39 | Danger zone | `/(app)/settings/danger` | 7 → 15 | Sign out everywhere, delete account (typed confirmation), purge deleted now | idle, confirm, done |
| 40 | Recently deleted | `/(app)/trash` | 7 | 30-day list with days-left countdown, restore, delete now | empty, populated, expiring |
| 41 | **Paywall** | `/(app)/paywall` | 7 | Expired state, plan summary, renew, "view records read-only", reassurance copy | expired, processing, success |
| 42 | Admin overview | `/(admin)` | 14 | Counts (users, active subs, trials ending 7d, MRR), 30-day signup sparkline, recent payments table (no PII) | loading, empty |
| 43 | Admin users | `/(admin)/users` | 14 | Search by business name/email, status, trial end, last active, suspend/unsuspend (with reason) | loading, filtered, suspended |
| 44 | Admin subscriptions | `/(admin)/subscriptions` | 14 | Payments list, webhook failures, retry verify, plan config | loading, failed-events |

#### 5.2a Screens added or removed by R2 (5 December 2026)

The table above is amended **in place** wherever the feedback changed a screen, so the numbers the review pack references stay stable. The new and deleted screens are listed here — the count moves from **44 to 50** (one deleted, seven added):

| Screen | Route | Step | Why it exists |
|---|---|---|---|
| **Category chooser** | sheet on the customer profile | R2.2b | "Measure" has to ask *which garment*; options are filtered by the customer's gender plus every `unisex` garment |
| **Body diagram** | sheet inside measurement entry | R2.2f | Front/back vector figure with labelled hotspots — only the labels for the chosen garment; tapping one jumps to that field |
| **Notification list** | `/(app)/notifications` | R2.3 | The in-app due/reminder feed the P8 engine already computes. Push stays deferred (DEF-03) |
| **Support** | `/(app)/support` | R2.3 | FAQ + "Chat on WhatsApp" (`wa.me`); the disabled "Chat" row is the V3 planning hook |
| **More hub** | `/(app)/(tabs)/more` (5th tab) | R2.3 | Settings · Income tracker · Community · Catalog · Bulk entry · Support · Log out |
| **Bulk entry** (placeholder) | inside More | R2.3 | Inert row + "available on a higher plan" badge — the 100-piece workflow is V2, but its entry point is reserved now |
| **Catalog** (placeholder) | inside More | R2.3 | Same treatment; real use needs server-side image storage (V2) |
| ~~Compare versions~~ | — | **deleted R2.2c** | Deleted with versioning |

**Consequences for the review pack:** `P9_REVIEW_PACK.md` §5.2 numbering no longer matches the build — screenshots must be regenerated (`npm run e2e:web -- --screens`) and `P9_DEMO_SCRIPT.md` re-scripted for the category flow. Both are re-issued **with** the R2 sign-off, not before.

---

## 6. MOCK-DATA-FIRST ARCHITECTURE (why Phase 10 is a swap, not a rewrite)

### 6.1 The rule

**Screens never import Supabase. Screens use hooks. Hooks use a repository interface. The repository is chosen by one environment variable.** When the client signs off, `EXPO_PUBLIC_DATA_SOURCE` flips from `mock` to `supabase` and the screens remain untouched.

```
Screen  →  hook (useCustomers)  →  Repository interface  →  mockRepo  |  supabaseRepo
                                                              ↑ build now    ↑ build in P10–P13
```

```ts
// src/data/index.ts
export const repo: Repository =
  process.env.EXPO_PUBLIC_DATA_SOURCE === 'supabase' ? supabaseRepo : mockRepo;
```

### 6.2 Domain types (mirrored by the DB in P10)

```ts
export type Unit = 'inches' | 'cm';
export type ProjectStatus = 'pending' | 'in_progress' | 'completed' | 'delivered' | 'archived';

export interface Customer {
  id: string; businessId: string;
  fullName: string; phoneE164: string; whatsappE164?: string; email?: string;
  photoUrl?: string; gender?: 'female' | 'male' | 'other';
  birthday?: string; anniversary?: string;   // 'MM-DD' — no year is ever stored
  notes?: string;
  deletedAt?: string; createdAt: string; updatedAt: string;
}

export interface CategoryField {
  id: string;              // IMMUTABLE — the key inside CategoryMeasurement.data
  label: string;           // editable: renaming "Chest" never moves a saved number
  group: 'upper' | 'lower' | 'length' | 'custom';
  type: 'number' | 'text'; unit?: Unit; required?: boolean; hint?: string;
  order: number;
  bodyAnchor?: string;     // body-diagram hotspot (R2.2f)
  archivedAt?: string;     // soft delete: leaves the form, keeps its numbers
}
export interface Category {
  id: string;
  businessId: string | null;   // null = platform standard, admin-owned, read-only to tailors
  name: string;
  gender: 'male' | 'female' | 'unisex';
  fields: CategoryField[];
  order: number; archivedAt?: string; createdAt: string;
}

/** One editable row per customer + category. No versions, no isCurrent (R2.2). */
export interface CategoryMeasurement {
  id: string; businessId: string; customerId: string; categoryId: string;
  data: Record<string, number | string | null>;   // keyed by CategoryField.id
  unit: Unit; notes?: string; updatedAt: string;
}

export interface Attachment {
  id: string; kind: 'photo' | 'reference' | 'wa_screenshot' | 'voice';
  url: string; caption?: string; width?: number; height?: number; sort: number;
}
export interface Project {
  id: string; customerId: string; name: string; measurementId?: string;
  status: ProjectStatus;
  orderReceivedAt: string;        // editable; defaults to today (R2.1)
  proposedStartAt?: string;       // optional — many jobs start the same day
  expectedDeliveryAt: string; collectedAt?: string;
  description?: string; instructions?: string; notes?: string;
  attachments: Attachment[]; createdAt: string; updatedAt: string;
}

export interface Subscription {
  status: 'trialing' | 'active' | 'expired' | 'cancelled';
  planName: string; trialEndsAt: string; currentPeriodEnd?: string;
}
```

### 6.3 Repository interface (the contract both implementations satisfy)

```ts
export interface Repository {
  auth: {
    signIn(email: string, password: string): Promise<void>;
    signUp(input: { fullName: string; email: string; password: string; referralCode?: string }): Promise<void>;
    signOut(): Promise<void>;
    requestPasswordReset(email: string): Promise<void>;
  };
  business: { get(): Promise<BusinessProfile>; save(patch: Partial<BusinessProfile>): Promise<void> };
  customers: {
    list(query?: string): Promise<Customer[]>;
    get(id: string): Promise<Customer>;
    create(input: NewCustomer): Promise<Customer>;
    update(id: string, patch: Partial<Customer>): Promise<void>;
    softDelete(id: string): Promise<void>;
    restore(id: string): Promise<void>;
    listDeleted(): Promise<Customer[]>;
  };
  /** Garment catalogue (R2.2). Standard rows are readable by all, writable by none. */
  categories: {
    list(): Promise<Category[]>;
    save(category: Category): Promise<Category>;   // business-owned only → else 'read_only'
    archive(id: string): Promise<void>;            // soft delete; values survive
  };
  measurements: {
    listByCustomer(customerId: string): Promise<CategoryMeasurement[]>;
    get(customerId: string, categoryId: string): Promise<CategoryMeasurement | null>;
    /** Upsert: one row per customer + category, edited in place. */
    save(input: { customerId: string; categoryId: string; data: CategoryMeasurement['data']; unit: Unit; notes?: string }): Promise<CategoryMeasurement>;
    remove(customerId: string, categoryId: string): Promise<void>;
  };
  projects: {
    list(filter: 'active' | 'pending' | 'in_progress' | 'overdue' | 'completed' | 'delivered' | 'archived' | 'all'): Promise<Project[]>;
    byCustomer(customerId: string): Promise<Project[]>;
    get(id: string): Promise<Project>;
    create(input: NewProject): Promise<Project>;
    update(id: string, patch: Partial<Project>): Promise<void>;
    setStatus(id: string, status: ProjectStatus): Promise<void>;
  };
  reminders: { due(from: string, to: string): Promise<Reminder[]> };
  subscription: { get(): Promise<Subscription>; startCheckout(): Promise<{ url: string }> };
}

// Input aliases used by the interface above
type NewCustomer = Omit<Customer, 'id' | 'businessId' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
type NewProject = Omit<Project, 'id' | 'attachments' | 'createdAt' | 'updatedAt'> & { attachmentIds?: string[] };
type BusinessProfile = {
  id: string; businessName: string; logoUrl?: string; phoneNumber?: string;
  whatsappNumber: string; email?: string; address?: string;
  socialMedia: { instagram?: string; facebook?: string; tiktok?: string };
  registrationInfo?: string; preferredUnit: Unit; referralCode: string; timezone: string;
};
type Reminder = {
  id: string; kind: 'delivery' | 'follow_up' | 'birthday' | 'anniversary';
  customerId: string; customerName: string; projectId?: string; projectName?: string;
  dueOn: string; daysUntil: number; phoneE164: string;
};
```

**Why not MSW / fetch mocking?** With React Native + native builds, request interception is brittle. A typed repository is simpler, type-safe, and becomes the *real* implementation's shape — so Phase 10 is genuinely a swap.

### 6.4 Mock behaviours that make the demo believable

| Behaviour | Implementation |
|---|---|
| Latency | 350–700ms artificial delay on every read/write, so skeletons and spinners are designed rather than discovered later |
| Failure injection | Dev menu toggle: every 6th mutation rejects with a friendly error → exercises error + retry states |
| Persistence | Mock DB hydrated from `src/data/mock/seed.ts`, persisted to AsyncStorage; "Reset demo data" in the dev menu |
| Offline mode | Dev toggle simulates offline → banner, queued mutations, sync chips |
| Subscription states | 3 demo accounts: trialing (9 days left), expired, brand-new/empty |
| Time travel | Dev menu shifts "today" +30 days → tests overdue/reminders without waiting |
| Images | 12 bundled placeholder portraits (~40 KB each) + 6 design-reference images |

**Demo dataset `DEMO-B1` — "Adaeze Couture", Lagos:** 12 customers, 18 projects (3 pending, 4 in progress, 3 completed, 3 delivered, 5 archived, 1 overdue), 2 customers with 2 measurement versions each, "Women — Standard" template with 18 fields, 3 items due today, 2 birthdays this week, 1 anniversary.

**Client demo script (≈6 minutes, entirely mock):** landing → install hint → register → business profile with logo → pick template → populated dashboard → open a customer → enter measurements with fraction chips → save v2 → compare v1 vs v2 → create project → mark completed → mark delivered (confirmation) → archive reminder → Due tab → WhatsApp preview → settings → referral card → paywall (expired account) → back to the populated account.

---

## 7. PHASED BUILD & TEST PLAN

### 7.0 Rules that make the phases work

1. **No phase starts before the previous phase's test gate passes.** A phase is "done" only when its exit checklist is green (see §8.3).
2. **Every phase ends with a deployed preview URL** (Vercel) the client can open on a real phone. Mock data, real device.
3. **Design freeze at P9.** After sign-off, UI changes go through a change note (scope + estimate), not silently into the next sprint.
4. **Backend is built twice on purpose:** once as mock (P0–P9) and once against Postgres (P10+). The repository interface is the contract that makes the second build cheap.
5. **Every write path is tested with two accounts** from P11 onward (isolation), and with an expired subscription from P13.
6. **Estimates assume one full-time developer.** Add ~15% for client feedback loops; parallelise design review with build where possible.
7. **Tick the plan, not your memory.** Phase status lives in the `Status` column of §7.1, and every session appends to §7.0b. The commit that passes a gate flips `⬜` → `✅` — or `◐` when a caveat remains, with the caveat written out. Do not mark `✅` while a gate item is unmet; list the gap instead.

### 7.0a Scope lock — 14 November 2026 (register updated 17 November 2026)

The client approved **every** deferral in `DIOKS_Tailors_MVP_Scope_Deferrals_and_V1.1.md` (33 rows: 26 deferred, 7 dropped) and left all unanswered decisions at their recommended defaults. Consequences for this plan:

- **P13B (referral credits) is descoped** from the MVP baseline — it returns in V1.1 only if funded. Baseline stays **70 working days**.
- **D-21** adds the consent columns + `wish_log` to P10 (+0.5 day) — absorbed inside P10's 5-day allowance, so the baseline does not move.
- **No feature will be added** to the MVP without a written `R` instruction against a register ID; anything raised in review is logged as V1.1 candidate instead.
- **Only D-03 (price) is still open** — a placeholder of ₦2,500/month is used in copy; the real figure is needed before P13, and it blocks nothing before that.
- **Register v1.1 (17 Nov 2026):** every decision box is now ticked. **D-22** adds `archived → in_progress` ("Reopen job", confirmed) to the status machine — decided during the P5 build and implemented in the mock UI, so the P10 trigger must allow exactly that one move out of `archived`. **DEF-27** (barcode / QR scanning) is registered as a **proposal only** after it appeared in the client's UI reference: not approved, not built, ~3 days if reinstated.

### 7.0b Build log — what is actually done (newest first)

One entry per working session. Facts only: what shipped, what was verified, what the next session should pick up. **Updated in the same commit that changes a gate.**

#### 2026-12-05 (session 25) · R2.3 — More hub, bell, support and the plan gate

**Shipped**

- **Fifth tab is More** (`(tabs)/more.tsx`): Settings, Garments & fields, Support, log out — plus the four roadmap items (income tracker, community, catalog, bulk entry) as **"Coming soon"** rows. Settings became a pushed screen at `/settings` with a back link.
- **Compact home header**: the display greeting shrank to `h2`, and **bell** + **help** icons sit beside a smaller avatar. The bell opens `/notifications` — the in-app due feed the P8 engine already computes (push is DEF-03); the help icon opens `/support`.
- **Support** (`/support`): WhatsApp-first with four real FAQs and a disabled "In-app chat" row reserved for V3.
- **Plan gate** (`features/plans/entitlements.ts`): feature keys + `PLAN_FEATURES` where every plan carries everything until the client answers the matrix — so the answer becomes data, not a screen change.

**Verified:** `npm run typecheck` clean · `npm test` **258/258** · e2e screen list extended (`/more`, `/notifications`, `/support`).

#### 2026-12-05 (session 24) · R2.2f — body diagram

`features/measurements/BodyDiagram.tsx`: a front figure drawn in SVG (no commissioned asset), one hotspot per `bodyAnchor` the chosen garment actually uses — a trouser lights the lower body, a gown the whole front. Tapping a hotspot or a field name scrolls to that group. Opens from **Where to measure →** on the entry screen.

#### 2026-12-05 (session 23) · R2.2e — the categories manager

`/settings/categories` lists the 14 standard garments (locked) and the tailor's own. A garment opens its fields: add (label, group, required), rename (the key never moves), reorder, **archive a field that holds values** (the numbers stay), archive the garment. Every edit saves immediately. The repository now refuses only `businessId === null` rows and stamps the caller's business on everything else — the RLS rule P10 enforces.

#### 2026-12-05 (session 22) · R2.2d — share measurements on WhatsApp

A seventh editable message, `measurement_share`, with three new tokens (`category`, `gender`, `fields`). **Share** appears on each measured garment: preview, then send — and the "Send to" field accepts **any number**, because a colleague helping with 100 uniforms is not a customer record. Stored databases gain the new template on their next read.

#### 2026-12-05 (session 21) · R2.2b + R2.2c — measure by garment, and delete versioning

- **R2.2b** (`5be6df1`): the customer profile's Measurements segment is a **garment list** (Taken / Not taken, filtered by gender); **Measure** opens a chooser; the entry screen works one garment at a time with per-garment drafts and an **upsert** save; jobs link a garment (`categoryId`) instead of a measurement version.
- **R2.2c** (`f3a8659`): `Measurement`, `Template`, `StandardTemplate`, the compare engine, its screen and its tests are **deleted**; onboarding is units-only; `MOCK_VERSION 4` re-seeds the demo with the old measurement book filed under **Custom / Other** (18 numbers) beside real garments; the field editor's maths moved to `features/categories/fields.ts` with **archive-not-delete** semantics; landing copy no longer sells versioning.
- Tests: 281 → 258 (28 version tests removed, 9 field tests added).

**Note for the next session:** the R2 demo script (`docs/P9_DEMO_SCRIPT.md`) now covers the round; the review pack needs `npm run e2e:web -- --screens` re-run before the client walkthrough, and the P9 signature is re-taken on that walkthrough.

#### 2026-12-05 (session 20) · R2.2a — category data layer (14 standard garments)

**Why:** the client's feedback (§7.0c) replaces "one versioned measurement per customer" with "one editable measurement per **garment**". That decision belongs in the data layer first, and it has to exist before P10 writes the measurement schema.

**Shipped** (commit `de96c9c` — additive; no screen touched)

- **Types** (`src/data/types.ts`): `CategoryGender`; `CategoryField` (extends `TemplateField` with `bodyAnchor` + `archivedAt`); `Category` (`businessId: string | null`, `null` = the admin's standard catalogue); `CategoryMeasurement` (one row per customer + category, no versions — becomes `Measurement` in R2.2c).
- **Catalogue** (`src/data/categories.ts`): one `FIELD_LIBRARY` of 26 shared definitions feeding **14 garments** — 7 men · 6 women · 1 unisex *Custom / Other*. Approved additions: `ankle`, `danshiki_length`, `shorts_length`, `kaftan_length`, `crotch_rise`. Helpers: `categoriesForGender()` (own gender + unisex; unknown or `other` sees all), `orderedCategories()` (archived last), `createStandardCategories()` (mutable copies).
- **Repository**: `categories.list/save/archive` + a new `read_only` error code — a platform row is refused the same way the P10 RLS policy will refuse it.
- **Seed + hooks**: the catalogue seeds idempotently (no `MOCK_VERSION` bump — a bump re-seeds the database and would wipe a tester's customers), plus `useCategories` / `useLiveCategories` / `useSaveCategory` / `useArchiveCategory`.

**Verified:** `npm run typecheck` clean · `npm test` **280/280** (was 262) — 18 new tests: 14 categories, unique field ids per garment, every legacy id keeps its label and group (no saved number orphaned), exactly the five approved new ids, rise measured wherever `trouser_length` is, gender routing 8 / 7 / 14, copies never mutate the constants, archived sorting.

**Next session — start here:** **R2.2b**, the visible half — customer profile shows a category list, the chooser, entry by garment with upsert.

#### 2026-12-05 (session 19) · R2.1 — the five quick wins from the client's test round

The client tested the P9 demo and returned 13 items (§7.0c). The five that needed no decision shipped first, one commit each so each could be shown on the demo link:

- `174c361` customer-profile project rows are **tappable** → project detail → Edit (they were dead: a `Card` with no `onPress` at all).
- `a026a9f` project filters: **Pending · In progress · Overdue** beside the existing Active / Completed / Delivered / Archived / All, in a scrollable chip row.
- `bc1e44f` **"New Job (Project)"** collects *date received* (editable, defaults to today), *proposed start* and *due*.
- `a88966d` birthday + anniversary are **month + day** (`MM-DD`; a year is never stored, so age is never implied), with a Month/Day picker; 29 February reminds on 28 February.
- `fc9da39` the app opens on **sign-in**; the landing moved to `/about`, linked from login and kept as the public/referral URL.

**Verified:** `npm run typecheck` clean · `npm test` 262/262 at that point · deployed to `dioks.lit-grp.com`.

#### 2026-11-29 (session 18) · Home preview — forest-dusk backdrop from the client's paywall reference

**Why:** the client supplied `C:\diosktest\pro_subscription_paywall_screens.html` and said the background behind the "Unlock Your Full Potential" panel is what they love — a five-stop night-sky gradient with a soft glow and white cards floating on it. They are open to greening it if it blends.

**Shipped (preview only — the client accepted Home "for now")**

- **`src/theme/backdrop.ts`** — `appBackdrop` with two palettes: `sky` (forest dusk, `#0A140E → #102118 → #16301F → #1D3C28 → #24472F`, emerald glow) and `nightSky` (the reference's exact `#0A0C26 → #121642 → #2B3278 → #8A94E0 → #DCE1FA`, indigo glow). Stops carry colour + explicit opacity (native SVG ignores alpha inside a colour string). Plus `onCanvas` text tokens (`strong`, `muted`, `subtle`, `accent`, `hairline`, `glass`).
- **`AppBackdrop`** — a two-rect SVG (sky gradient + radial glow), decorative and hidden from screen readers.
- **Home** renders the backdrop inside its own page (transparent shell), with the greeting, section titles, counts, "See all" link and customer names switched to `onCanvas`; cards stay white with dark text, exactly like the reference's plan cards; `StatusBar` light on Home. `EXPO_PUBLIC_BACKDROP=night` swaps to the indigo palette at bundle time.

**Learned (important for the rollout)**

- A backdrop behind the navigator is **invisible**: React Navigation paints `#F2F2F2` on its scene containers and the root Stack set `contentStyle: colors.canvas`. Both had to be found by inspecting the DOM layers.
- Making those navigator backgrounds transparent works — but it exposes **every** transparent-rooted screen (Settings, Due, Projects, auth, onboarding) to the dark backdrop while their text is still dark. So the app-wide version cannot be partial: transparent navigation theme + an `onCanvas` text sweep across ~30 screens + status bar + empty states must land in one commit.

**Verified**

- Captured pixels (proves the gradient is actually painted, not just present): forest top-left `#0a140e`, glow `#112a1d`, middle `#132b1c`; night top-left `#0a0c27`, glow `#181a47`, middle `#242966`. Bottom sample is the forest tab bar, as expected.
- `npm run typecheck` clean · `npm test` **251/251** · `npm run build:web` exports · journey test **14/14** with the new Home.
- Previews: `.tmp-shots/backdrop-home.png` (forest), `.tmp-shots/night-backdrop-home.png` (indigo), plus Settings pairs for contrast.

**Open:** the client said "home page ok for now" — the other 37 screens remain light and **no decision has been taken** between forest and indigo, nor whether to roll the backdrop out at all. The rollout is queued as an optional design change after P9 sign-off; it touches the navigation theme, ~30 screens' text colours, the status bar and the review pack.

#### 2026-11-26 (session 17) · P9 engineering complete — dev gating, journey test, review pack

**Shipped**

- **Dev surfaces are gated** (`src/lib/dev.ts`): `showDevTools = __DEV__ || EXPO_PUBLIC_SHOW_DEV === '1'`. A plain `npm run build:web` hides the landing's "View the design system" CTA, drops the menu row and redirects `/dev/gallery` to the landing; the demo build is exported with `EXPO_PUBLIC_SHOW_DEV=1` so the client can still open the gallery. Verified 3/3 on a default build.
- **Gallery cleaned up**: stale "wine on warm paper" copy replaced with the green identity, and a **Reset demo data** action (typed confirmation → `resetMockDatabase()` → sign out) so walkthroughs start from the seeded studio.
- **Journey test** `scripts/e2e-web.js` + `npm run e2e:web`: serves `dist/`, drives headless Chrome over CDP (no Playwright dependency), performs a **real login** and walks 14 steps — landing, home, customers, profile, due, WhatsApp preview, settings, subscription, templates, trash, danger zone, paywall, expired read-only, blocked write. Fails loudly with the text it saw; one screenshot per step. **14/14 pass.**
- **Its extra modes**: `--a11y` audits every route for controls under 44px, images without alt/aria-hidden and unlabelled fields, and captures 130% zoom screenshots; `--screens` captures **38 screens** for the review pack; `--devices` renders the seven busiest screens at 375×667 / 390×844 / 412×915 and fails on horizontal overflow (**21/21 clean**).
- **Accessibility fixes found by the audit**: the Due tab's inline "WhatsApp"/"View details" links were ~18px on web (RN Web ignores `hitSlop`) → now 44px targets; the decorative hero photograph now carries `alt=""` plus `aria-hidden` on its wrapper. Audit is clean on all six routes (0 / 0 / 0) and nothing clips at 130%.
- **Project detail WhatsApp** now opens the same template preview sheet as the Due tab instead of a hard-coded greeting — closes one of the two P8 open items.
- **CI** (`.github/workflows/ci.yml`): Node 22, `npm ci` → typecheck → tests → web export, artifact uploaded. Closes the long-standing P0 "no CI" gap; `npm run lint` stays out until ESLint is installed.
- **The seed is frozen by a test** (`src/data/mock/__tests__/seed.test.ts`, 9 tests): version, both studios, six live + two binned customers, the three templates with their exact field counts (18/14/10), the eight jobs and their statuses, one current measurement per customer, a settings row and six messages per business, the trial/expired pair, and no dangling references or duplicate ids. The walkthrough script and review pack describe this dataset, so drift now fails the suite instead of quietly changing the demo.
- **Stale copy swept**: the landing and settings footers said "Phase 7" (now Phase 9), the gallery claimed a "Phase 1 gate", and a clipboard comment promised a P8 package that was never added.
- **P9 documents**: `docs/P9_SIGNOFF.md` (the signature form, with verified/not-verified/accepted-gaps sections), `docs/P9_DEMO_SCRIPT.md` (2-minute walkthrough with timings and words, plus a 6-minute extended route), `docs/P9_REVIEW_PACK.md` (all 38 captured screens mapped to §5.2 numbers, what is deliberately absent, and how to regenerate).

**Verified**

- `npm run typecheck` clean · `npm test` **248/248** (was 239; +9 seed-freeze tests) · `npm run build:web` exports (both flag modes).
- `npm run e2e:web` → 14 passed · 0 failed. `npm run e2e:web -- --a11y` → 0 controls under 44px, 0 unlabelled images, 0 unlabelled fields on `/`, `/customers`, `/due`, `/settings`, `/settings/preferences`, `/paywall`; 130% zoom clean. `npm run e2e:web -- --screens` → 38 screens.
- Screen sweep reviewed by eye: landing, onboarding business, measurement entry, project detail, template editor all render on the client identity with no clipping.

**Still required to close P9 — the reviewer's half:** run the three devices (iPhone SE, iPhone 13, Pixel 6a), confirm a reminder actually fires, confirm WhatsApp opens the right chat with the right text, then sign `docs/P9_SIGNOFF.md`. Also outstanding and flagged on the form: the plan price (D-03), the hero photograph's licence, and the two never-built screens from P2 (pricing, legal) which the client can accept as post-signoff work or request now.

**Next session — start here:** P9 review support (fix the notes list) → on signature, P10 · Supabase foundation & hardened schema (§9 of this plan).

#### 2026-11-26 (session 16) · P8 closed — due engine, WhatsApp sending, device reminders

**Shipped**

- **`src/lib/timeZone.ts` + 8 tests** — `todayInZone()` answers "what day is it?" in the studio's timezone via `Intl` (23:30 UTC is already tomorrow in Lagos; London switches at the DST boundary), `zoneOffsetMinutes()` and `zonedDateTime()` turn a wall-clock reminder time into an instant, resolving the offset twice so a DST jump cannot shift a notification.
- **`src/features/due/engine.ts` + 15 tests** — one pure pass over projects and customers: deliveries (pending/in-progress), **follow-ups** (completed, awaiting pickup), birthdays and anniversaries (next occurrence, 29 Feb → 1 Mar), grouped overdue / today / this week, sorted by group → days → kind → name. Arithmetic is ISO-date maths (`daysBetweenISO`), so DST can never change "three days away". Overdue has no lower bound; celebrations roll forward. The **+30-day clock test** moves `today` and asserts every job becomes overdue, the follow-up stays one, and celebrations drop out.
- **`src/features/whatsapp/send.ts` + 7 tests** — kind → template (`delivery_reminder`, `ready_for_pickup`, `birthday`, `anniversary`), token values (first name, job, `12 Dec`, business), rendered message, and a `wa.me` link with digits only and an encoded body (null when there is no number).
- **`src/lib/reminderCopy.ts` + `src/lib/reminderSchedule.ts` + 8 tests** — notification copy ("Delivery overdue", "Ready for pickup today", "Birthday tomorrow", with "· 2 days late" in the body) and the scheduling rule: future items only, fire at the saved time in the studio timezone, drop anything already past, keep the nearest 20.
- **`src/lib/notifications.ts`** — `expo-notifications` (**~58.1.9**, added) behind a lazy native import: web reports `unsupported` instead of crashing; permission is read/requested separately; Android gets a `reminders` channel; `syncScheduledReminders()` cancels then schedules the nearest 20 with DATE triggers and returns `{ scheduled, permission }`; `cancelScheduledReminders()` for when the switch goes off.
- **Wiring** — `useDueItems()` builds from the existing customer/project caches (so every existing invalidation refreshes it), `ReminderScheduler` mounts once in `(app)/_layout.tsx` and re-syncs silently, `useReminderStatus()` exposes permission + preference to screens.
- **`WhatsAppSheet`** — preview of the exact text (template label, customer/job subtitle), `Send on WhatsApp` (WhatsApp-green button) and `Edit this message` → Settings, so nothing leaves unseen.
- **Due tab rebuilt** on the engine: three groups with overdue numerals, per-row **WhatsApp** and **View details**, and an honest reminder-state card (browser → in-app only; blocked → open phone settings; off → open preferences; on → "nearest 20 scheduled for 08:00").
- **Home**: a **Today card** (overdue / due today / next 7 days) that opens Due, the delivery list switched to the engine (pickups labelled "ready for pickup"), and celebrations' "Wish" now opens the same WhatsApp preview instead of a hard-coded message.
- **Preferences**: turning reminders on asks for permission after the tap (denied → stays off with copy; web → saved with "device reminders work in the installed app"), turning off cancels scheduled reminders. Also fixed the switch's accessibility state (`aria-checked` was not emitted by `accessibilityState` alone).

**Verified**

- `npm run typecheck` clean · `npm test` **239/239** (was 201; +38) · `npm run build:web` exports.
- Headless Chrome at 430×932 @2× against the exported build, signed in as Adaeze:
  - Due: `7 items in the next 7 days`; **Overdue 2** — Kaftan (follow-up, 2 days late, "due 24 Nov") and Corporate shirt (1 day late, "due 25 Nov"); **This week 5** — Agbada set (pickup tomorrow), Ankara jumpsuit (+2), Adaeze's birthday (+3), Wedding gown (+5), Bola's birthday (+6); browser reminder card reads "Device notifications need the installed app…".
  - WhatsApp sheet from a row: Birthday template → **"Happy birthday Bola! Wishing you a beautiful year ahead. — Adaeze Couture"** — no `{{tokens}}`, Send on WhatsApp + Edit this message.
  - Home: Today card **2 overdue / 0 due today / 5 next 7 days**, "Next up" rows with pickup labels, two celebrations with Wish → same preview sheet.
  - Preferences on web: switch off → `remindersEnabled=false`; switch on → `true` and toast **"Saved — device reminders work in the installed app"**; DOM check `role=switch aria-checked=true`.
- Fixed during that pass: the overdue row wrapped its timing text (moved the date into the subtitle and gave it two lines), the switch's missing `aria-checked`, and two Home labels that counted different things ("Next up", "Next 7 days").

**Open, deliberately:** native iOS/Android were not booted here, so the gate's "a scheduled notification actually fires on a device" is proven by the selection/offset tests and Expo's own scheduling, not observed on hardware — do that first in P9; `follow_up` means "completed, awaiting collection" (a delivery-chasing follow-up is not modelled); the project-detail WhatsApp button still opens a free-form chat rather than a template; browsers keep the in-app list only.

**Next session — start here: P9 · Polish, demo build + client sign-off** (§7.2): final copy/spacing pass, freeze the seed dataset, hide the dev routes in production, record the two-minute walkthrough, run the full 44-screen regression on iPhone SE / iPhone 13 / Pixel 6a + Safari/Chrome, and put the written sign-off form in front of the client. P10 (Supabase) waits for that signature.

#### 2026-11-26 (session 15) · Client brand identity — blended hero photo, exact emblem, reference tokens

**Source:** the client's reference page (`C:\diosktest\index.html`, 611 lines) and its photograph `images/hero-tailoring.jpg`. Their logo is drawn inline in that page; their tokens are Tailwind `brand.*` values; their hero is a CSS `background-image` stack. This session reproduces all three in the app.

**Shipped**

- **`theme/tokens.ts` replaced with the reference palette** — logo green `#0C7A1B` / pressed `#096315`, forest ink `#16301B` (headlines, tab bar, feature disc), mint `#E5F3E6`, sage `#E6ECE4`, ivory `#F8F7F2` / `#F1EFE6`, `#FAF9F5` raised surface, `#32D74B` presence dot, forest-tinted card and CTA shadows, warm ivory washes. Contrast re-measured: ink 16.5:1, muted 7.3:1, subtle 5.3:1 (was 3.2), primary 5.5:1 with white / 5.1:1 on ivory, warning 5.4:1.
- **`BrandMark` is now the client's own drawing** — rounded frame, serif D, two leaves with white veins, mannequin, wrapped tape with tick marks, all paths copied from their SVG (viewBox 0 0 120). `assets/brand/mark.svg` mirrors it and **`npm run brand:icons`** (Chrome as rasteriser, no image dependency) regenerates `icon.png` (1024), `favicon.png`, `splash-icon.png`, Android foreground/monochrome/background and `public/icons/192|512.png`. `app.json`, the manifest and `public/index.html` now use ivory `#F8F7F2`.
- **`HeroBackdrop`** — the photograph (copied to `assets/images/hero-tailoring.jpg`, 496 KB) with the reference's two CSS gradients rebuilt as `react-native-svg` `LinearGradient` overlays: ivory 1 → 0.96 → 0.35 → 0 horizontally, and a vertical wash that dissolves the photo into the canvas before the body copy. Band height 355 + safe area, photo anchored right, decorative only.
- **Landing rebuilt to the reference** (`(public)/index.tsx`, `Screen padded={false}` so the photo bleeds): 42px white logo tile + DIOKS/FashionSuite wordmark + hamburger sheet; 33/37 forest headline with the green italic *can’t* and the 56×3 rule; 15/23 lede; **56px pill CTA with fixed 24px slots** (rocket left, centred label, chevron right); **50px outlined pill** (1.5px green rule, ivory glass, eye icon); three-column trust row with hairlines and **filled** shield/bolt/lock glyphs; 24px measurement card (sage avatar, calendar meta, mint `IN` pill with the `#32D74B` dot, four 28px glyphs — mannequin, tape roll, hip outline, diagonal ruler — and 20px tabular values); forest feature card with the white scissors disc. Our numbered benefits and footer stay below the fold.
- **`Button` extended**: `variant="outline"`, `size="lg"` (56 / 50), `pill`, `trailingIcon`, and the slot layout (`justify-content: space-between` with 24px icon slots so the label stays optically centred). App utility buttons keep their 14px radius.
- **`icons.tsx` + 12 glyphs from the reference**: menu, chevron, rocket, eye, calendar, scissors, filled shield-check/bolt/lock, filled user, and the four measurement glyphs.

**Verified**

- `npm run typecheck` clean · `npm test` **201/201** · `npm run build:web` exports.
- Headless Chrome at 430×932 @2×: landing (top, scrolled, menu), login, home, customers, settings, gallery — `.tmp-shots/brand-*.png`. The landing screenshot matches the reference's composition: photo blending right-to-left, two-line headline, both CTAs, trust row, card, feature card.
- Fixed while checking: the CTA stacked vertically (a `Pressable` defaults to `column`, so the slot layout needed `flexDirection: 'row'`), and the photo wash was strengthened because the tape sat behind the second line of body copy.

**Open:** the benefits block below the feature card is ours, not in the reference (easy to drop); the hero photograph's licence should be confirmed before public launch, and the 496 KB JPEG will be re-encoded to ≤120 KB in P12's image pipeline; native builds are not booted, so gradient/`contentPosition` behaviour is web-verified only.

**Next session — unchanged: P8 · Due engine, WhatsApp send + notifications** (§7.0b session 14 has the hand-off detail).

#### 2026-11-26 (session 14) · P7 closed — settings, paywall, referral, export, trash, danger zone

**Shipped**

- **Data layer grew the three P7 entities** (`types.ts`, `repository.ts`): `BusinessSettings` (reminders on/off, `HH:MM` reminder time, light-only theme, `deletionRequestedAt`), `WhatsAppTemplate` (6 keys, editable body) and `Referral` (invitee business, joined date, trial/subscribed). New repository namespaces `settings`, `whatsapp`, `referrals`, `account` (`requestDeletion` / `cancelDeletion`), plus `customers.purge(id)` and `subscription.renew()`. `MOCK_VERSION` → **2**, so a stored v1 database re-seeds instead of half-loading the new shape.
- **`src/lib/subscription.ts` + 13 tests** — one rule for the data layer and the UI: `subscriptionPhase()` turns a stored `trialing` row whose end date has passed into **expired**, `isSubscriptionActive()` gates writes, `subscriptionDaysLeft` counts calendar days, `subscriptionKeyDate` returns the date that matters. The mock's write gate now calls the same function (the old private copy is gone), and `subscription.renew()` deliberately bypasses it — a lapsed account must be able to pay.
- **`src/lib/trash.ts` + 8 tests** — `TRASH_RETENTION_DAYS = 30`, `trashExpiresOn`, `trashDaysLeft`, `trashExpiryLabel` (“Deletes today / tomorrow / 7 days left”), `isExpiring` (final week) and `trashSummary`. The trash screen and the danger zone read the same arithmetic, and `requestDeletion()` schedules +30 days from the same constant.
- **`features/business/validation.ts` + `BusinessProfileForm` + 10 tests** — onboarding profile (screen 10) and Settings → Business profile (33) now render **the same form** and validate through the same zod schema; the 279-line duplicate is gone. `toBusinessProfilePatch` clears optional fields instead of storing empty strings.
- **`features/whatsapp/templates.ts` + 8 tests, `data/whatsappTemplates.ts`** — the six shipped messages and their tokens (`{{customer}} {{project}} {{date}} {{business}}`). `renderTemplate` leaves a token **visible** when its value is missing (never “Hello !”) and never deletes unknown tokens; `validateTemplateBody` rejects typos by name (min 10 / max 480 chars) and accepts every shipped default.
- **Screens** (all with loading, empty and error states): `(tabs)/settings` rewritten as the hub (studio / plan / data sections, plan row reads the derived phase); `settings/business`; `settings/preferences` (unit saved to the business, default template by `isDefault`, reminders row as one 44px switch, time sheet 07:00–20:00, theme disabled with copy); `settings/whatsapp-templates` (list + editor sheet with token chips, live preview, restore default); `settings/subscription` (status, dates, inclusions, mock renewal, account summary, payment placeholder); `settings/referral` (selectable code, WhatsApp invite, copy with a native fallback message, joined list, credit card that states credits are descoped); `settings/export` (scope, format, email target, preparing → ready); `settings/danger` (sign out everywhere, purge the bin, delete account with typed business name and a scheduled state that can be cancelled); `(app)/trash` (30-day countdowns, restore, delete now); `(app)/paywall` (expired/active states, renewal, read-only reassurance). `customers/deleted.tsx` is now a redirect to `/trash`, and the customers-tab shortcut points there.

- **Read-only is enforced in the UI, not just the repository.** `useReadOnly()` (react-query over `repo.subscription.get()`) drives: a `PaywallNotice` replacing the whole form on new customer, edit customer, measurement entry, new job, edit job and attachments; a `ReadOnlyBanner` plus disabled Edit on project detail; a disabled Save in the template editor; disabled Reopen in the archive; a disabled Revert on compare; disabled restore/delete in the trash and danger zone; a banner on the settings hub. The repository still rejects the write, so a missed path fails safe with `subscription_expired` copy.
- **Paywall words come from one module** (`features/subscription/copy.ts`) — the banner, the blocked-write notice and the paywall screen cannot diverge.
- **Seed (demo data):** two soft-deleted customers (23 and 2 days old → “7 days left” and “28 days left”), two referrals for Adaeze (`Tola Bridals` on trial, `Nneka Stitches` subscribed), one settings row and six messages per business.

**Verified in the browser** (CDP against the exported `dist/`, signed in through the mock session key):

| Check | Result |
|---|---|
| Settings hub (Adaeze) | business card, `Free trial · 9 days left`, `Trial ends 5 Dec 2026`, `3 templates`, `6 templates`, `Recently deleted 2`, Phase 7 footer |
| Business profile | prefilled name/WhatsApp (`Saved as 0803 123 4567`), logo row, extra-details drawer, `Save changes` |
| Preferences | unit Inches → **centimetres persisted in AsyncStorage** (`preferredUnit=cm`) and back; tapping the reminders row → `remindersEnabled=false` and the hub then reads **`Inches · reminders off`**; the time row is disabled while off; re-enabled → sheet → **`18:00` persisted** |
| WhatsApp messages | six messages with their copy; editor sheet showed `79 of 480 characters`, the four token chips and the preview **“Happy birthday Bola! Wishing you a beautiful year ahead. — Adaeze Couture”** |
| Subscription | `FREE TRIAL · MVP Regular · 9 days left`, ₦2,500 placeholder (D-03), inclusions, `Add another 30 days`, account rows |
| Referral | `DIOKS-ADAE`, share/copy, **₦0.00 with the descope note**, `Tola Bridals — On trial`, `Nneka Stitches — Subscribed` |
| Export | `6 customers · 8 projects`, delivered to `adaeze@dioks.app`; tap → **`READY · Sent to adaeze@dioks.app`** |
| Trash | `Amaka Obi — 28 days left`, `Ifeoma Nwosu — 7 days left` |
| Danger zone | `Delete 2 now` → confirm `Delete 2 permanently?` → **`Nothing to delete`**, toast `2 deleted permanently`; store went 10 → 8 customers / 0 deleted; `/trash` showed the empty state |
| Expired account (`expired@dioks.app`) | hub shows the read-only banner and `Expired · read-only`; customers list stays readable (2 customers); **`/customers/new` renders the paywall notice, no form**; paywall shows `EXPIRED`, ₦2,500 and the three reassurance lines |
| Renewal | `Renew subscription` on the paywall → **`ACTIVE · Paid until 26 Dec 2026`** + `Subscription renewed for 30 days` |

`npm run typecheck` clean · `npm test` **201/201** (was 153) · `npm run build:web` exports.

**P7 gate: met.** Open, deliberately: export is simulated (the Edge Function, zip and signed link are P15); notifications are a saved preference only (device scheduling is P8); clipboard on native returns false and the screen says “long-press to copy” instead of adding `expo-clipboard` early; referral credit is a stated ₦0.00, not a working ledger (P13B is descoped); “sign out everywhere” ends the single mock session.

**Next session — start here: P8 · Due engine, WhatsApp send + notifications** (§7.2): timezone-aware due windows over deliveries, follow-ups, birthdays and anniversaries, the Due tab reading the engine, the notification permission flow + local scheduling of the nearest 20, and `openWhatsApp()` using the six saved messages with the token renderer and a preview sheet. `reminders.due(windowDays)` already returns deliveries plus celebrations; `renderTemplate` / `SAMPLE_TEMPLATE_VALUES` and `business.settings.reminderTime` are the pieces to build on.

#### 2026-11-16 (session 13) · Fix — back/close did nothing on a deep link

**Reported:** opening `http://localhost:8081/customers/cus_1/measurements/new` directly (or refreshing on it) left the `← Back` button dead.

**Cause:** `router.back()` is a no-op when the history stack has no previous entry — which is exactly the state after a direct URL load or a browser refresh. The button looked broken, but the router had nowhere to go.

**Fix:** `src/lib/navigation.ts` → `goBack(router, fallback)`:

```ts
if (router.canGoBack()) router.back();
else router.replace(fallback);   // the screen's logical parent
```

Typed routes cannot express a path assembled at runtime, so the fallback is cast **once** inside the helper (`fallback as never`) rather than sprinkling casts across 26 call sites. Applied to **all 26** `router.back()` calls in the app — 20 in the `(app)` group (measurements, projects, customers, attachments, templates, archive, compare) and the 6 in `(auth)`, `(onboarding)` and the dev gallery — each with a sensible parent:

| Screen | Fallback |
|---|---|
| Measurement entry / customer edit / new job | `/customers/{id}` |
| customer profile | `/customers` |
| project detail / attachments / project edit | `/projects` · `/projects/{id}` |
| templates editor / list | `/templates` · `/settings` |
| archive screen | `/projects` |
| auth + onboarding | `/login` · `/` · `/welcome` · `/business` |

**Verified in the browser:**
- deep link `/customers/cus_1/measurements/new` → `← Back` → **`/customers/cus_1`** (profile) ✅
- profile → `Measure` → `← Back` → `/customers/cus_1` (normal pop) ✅
- `npm run typecheck` clean · `npm test` 153/153 · `npm run build:web` exports.

#### 2026-11-16 (session 12) · P6 closed — templates list + editor, custom fields

**Decisions taken (client, 17 Nov):** (1) a rename is **new wording, same field** — never "another body part", so labels always come from the current template; (2) **custom fields are wanted** — a tailor must be able to add a measurement the seeded list never had.

**Shipped / verified**

- **`features/templates/fields.ts` + 14 tests** — the history guarantee as code: `renameField` changes `label` and nothing else; `createField` mints a permanent `custom_<slug>` id (`_2`, `_3` on collision); `moveField` swaps and renumbers 1..n with no gaps; `removeField` closes the gap; `setFieldRequired`; `duplicateLabel` is case-insensitive and ignores the field being edited; `fieldsWithValues` reports which ids already hold data.
- **`features/templates/validation.ts` + 5 tests** — zod rules for a new field (2–40 chars, no duplicate labels), a rename (same rules, excluding itself), and a template (needs a name and at least one field).
- **Templates list** (screen 31, `(app)/templates`) — name, field count, `Default · used for new measurements` badge; reached from **Settings → Measurement templates** (the "Phase 6" placeholder row is gone).
- **Template editor** (screen 32, `(app)/templates/[id]`) — template name, numbered field rows with group/unit/custom tags, ↑/↓ reorder, tap a field to rename it / toggle required / remove it, `Add a field` sheet with group chips, and a sticky `Save template`. Every field edit is local until save, so an accidental tap is one `←` away.
- **Verified in the browser:** Settings → Templates → `Women — Standard` → `Add a field` → "Head circumference" → **19 fields**; renamed `Neck` → `Neck (base)` (still required, still in position 1); `Save template`; then the entry form for Bola read **"0 of 19 filled"**, showed **`Neck (base)`** and **`Head circumference`** — proving the rename propagates, the custom field reaches the form, and both screens share one cache.
- `npm run typecheck` clean · `npm test` 153/153 (was 134) · `npm run build:web` exports.

**P6 gate: met.** Editor (rename / add / reorder / delete / validation) + compare with deltas + copy-forward revert. Open, deliberately: reorder uses ↑/↓ rather than drag (no drag dependency added), the delete warning is explanatory rather than count-based (the `Repository` has no bulk measurement read until P10), and the field list doubles as the live preview.

**Next session — start here: P7 · Settings, paywall, referral & export UI** (§7.2): settings hub + business profile, preferences (units, notifications), WhatsApp template editor with token preview, subscription screen + paywall (read-only when expired, everywhere), referral card, export screen, trash and danger zone. `Sheet`, `ConfirmDialog`, `Toast`, `SegmentedTabs`, `useCustomer`/`useDeletedCustomers` and the expiry gate in the mock are already in place; `repositoryErrorCopy.subscription_expired` is the copy to drive the paywall from.

#### 2026-11-16 (session 11) · P6 first slice — version compare and revert

**Shipped / verified**

- **`features/measurements/compare.ts` + 9 tests** — `compareVersions` normalises **both** versions into one display unit before diffing, so a value recorded in inches and later in cm compares honestly (86.36 cm ≈ 34 in → `+1.5`, not `+54.36`). Each row carries `note: changed | same | new | removed | missing`, so a cleared field reports *cleared* instead of a fake delta. Plus `compareSummary`, `summaryLabel` ("2 changed · 1 new") and `changedRows`.
- **Compare screen** (screen 24, `(app)/customers/[id]/measurements/compare`) — `?from=&to=` version params (defaults: previous → current), header `v1 (19 Jul) → v2 (4 Nov)`, a **Changed only** toggle, rows showing `31" → 32 1/2"` with `↑ +1 1/2` (the fraction formatter earning its keep), and a **Revert to v1** action behind a confirmation.
- **Revert is non-destructive by construction** — it calls `saveVersion` with the old values and unit, so history grows instead of changing: the confirm copy says exactly that, and the toast reads `v1 restored as v3 · nothing was overwritten`.
- **Profile wiring** — the current-version card gained "Compare with the previous version"; each history row is now tappable and opens a comparison of that version against the current one.
- **Verified in the browser:** `v1 → v2` showed `2 changed`, changed-only gave Waist `31" → 32 1/2" ↑ +1 1/2` and Hip `40" → 41" ↑ +1`; turning the toggle off listed all 18 fields with `0` for the unchanged ones; `Revert to v1` → confirm → profile now reads **Version 3 · current** with Waist `31"` and the next action `New measurement · v4`, proving v1's values were saved as a new version and v2 stayed in history.
- `npm run typecheck` clean · `npm test` 130/130 (was 121) · `npm run build:web` exports.

**Follow-up in the same session — copy-forward confirmed with provenance.** Client confirmed revert should *copy forward* rather than flip a pointer back. So the copied version now records where it came from: `Measurement` gained `copiedFromVersion` and `sourceRecordedAt` (the original date, carried through any chain of reverts), `provenanceLabel()` renders `copied from v1 · measured 19 Jul`, and both the current card and every history row show it. The confirmation copy states the date being carried. Verified: the profile reads `Version 4 · current · 17 Nov 2026 · inches · copied from v1 · measured 19 Jul` — so a tailor can see at a glance that today's "31 inches" came from July's measurement. 4 more tests (134/134).

**Remaining in P6:** the templates list and editor (screens 31/32) — add / rename / reorder / delete a field, zod `TemplateV1` validation, live preview, and a warning before deleting a field that has values in saved measurements. The stable-field-key rule (rename must not orphan history) is already how `templates.ts` is built, so the tests for it only need the editor.

#### 2026-11-16 (session 10) · P5 closed — attachments grid

**Shipped / verified**

- **Attachments grid** (screen 29, `(app)/projects/[id]/attachments`) — two-column grid of compressed photos with caption bars, `Add photo` (library) and `Take photo` (camera) via the existing `lib/image.ts` picker/compressor, a 12-photo cap, and a per-photo sheet for **caption** and **remove** (remove takes a second confirmation). Empty, loading and error states included; every write goes through `useUpdateProject` so the project cache stays consistent.
- **`features/projects/attachments.ts` + 8 tests** — sort indices, id generation, trimmed captions (empty → `undefined`), add/remove/caption list maths, count copy and the cap predicate.
- **Project detail** gained an `Attachments · n` row with View/Add, so the grid is reachable from the job.
- **Verified in the browser** (attachments injected into the mock DB as data-URI images, since a headless run cannot answer the OS file picker): grid renders `3 attachments` with **3 painted `<img>` elements**; tapping a tile opens the sheet ("Photo · Edit the caption or remove it · Caption · Save caption · Remove photo"); remove + confirm drops the count to `2 attachments` and toasts "Photo removed".
- `npm run typecheck` clean · `npm test` 121/121 (was 113) · `npm run build:web` exports.

**P5 gate: met.** Full status machine with confirmations, attachments, archive (plus reopen), overdue derivation — all exercised in a browser, and the mock refuses any illegal transition so a future UI regression cannot write a bad status.

**Next session — start here: P6 · Templates + version comparison** (§7.2): templates list, editor (add / rename / reorder / delete with warnings), zod `TemplateV1` validation, live preview; then compare versions with deltas and "revert as new version". `formatDelta` / `changedFieldIds` / `draftFromValues` from `lib/units.ts` and `features/measurements/validation.ts` were built for exactly this and are still unused — wire them here. The standalone `[id]/measurements` route (deferred from P4) is the natural home for history + compare.

#### 2026-11-16 (session 9) · P5 third slice — machine enforced in the mock, edit job, shared ProjectForm

**Shipped / verified**

- **The machine moved to `src/lib/projectStatus.ts`** so the data layer can import it without a features→data inversion. Screens, the test file and every import path were updated; no behaviour changed.
- **The mock now refuses illegal moves** — `projects.setStatus` throws a new `invalid_transition` RepositoryError (`"That status change is not allowed. Pull to refresh and try again."`) when `canTransition(current, next)` is false. This is the rule P10's Postgres trigger will enforce, so a future UI regression now fails at the data layer instead of writing a bad status.
- **`ProjectForm` extracted** and shared by create and edit: name, delivery date, description, instructions, notes, blur validation, sticky footer, and a slot for a context card above the fields. `new.tsx` dropped to ~130 lines.
- **Edit job** (screen 27, `(app)/projects/[id]/edit`) — prefilled via `toProjectFormValues` (2 tests, round-trips through the schema), customer shown but **not editable**, status preserved and displayed, save → `Job updated` → back to the detail. Reachable from a new `Edit` action in the detail's top bar.
- **Deliberate deviation from screen 27's "delete (soft)":** jobs have no `deleted_at` and the `Repository` contract has no project delete — `archived` is the designed end of a job, and the machine is the single place a job retires. The edit screen says so instead of inventing a second delete path. Needs your confirmation either way.
- **Verified in the browser:** detail → `Edit` → prefilled form (`Adaeze Okafor · status stays in progress`, `Measurements v2 · inches`, `IN PROGRESS`) → renamed to `Ankara jumpsuit (2nd fitting)` → `Save changes` → detail shows the new name with the toast `Job updated` and the status untouched. The new-job form was re-shot after the refactor to prove it still works.
- `npm run typecheck` clean · `npm test` 113/113 (was 111) · `npm run build:web` exports.

**Remaining in P5:** attachments grid (screen 29 — camera/library via the existing picker, caption, delete). Then P6 templates + compare.

#### 2026-11-16 (session 8) · P5 second slice — reopen decision, new job, archive by year

**Decision taken (client: "proceed" on the recommendation):** `archived → in_progress` is now a **legal transition**, implemented as an explicit "Reopen job" action with its own confirmation. The plan's machine and its tests were updated in the same commit, so the DB trigger in P10 has an exact spec to enforce.

**Shipped / verified**

- **Status machine** — six legal moves now (the pairwise test asserts all 25). `actionsFor('archived')` returns a confirmed *secondary* action, so an archived job still shows its "finished and filed" note **and** a reopen button rather than losing the note.
- **New job** (screen 25, `(app)/customers/[id]/projects/new`) — name*, expected delivery* (defaults to today + 14 days), description / instructions / notes, a **measurement link toggle** that defaults to on when a current version exists, saves as `pending`, then lands on the detail with a toast. `features/projects/validation.ts` + 8 tests (real dates, past dates allowed, 500-char caps, received-date defaults to today).
- **Archived screen** (screen 30, `(app)/archived`) — grouped by year (newest first, using `collectedAt` then `expectedDeliveryAt`), 250 ms search over job and customer, per-row `Reopen` + `View`, empty/no-match states, and the reopen confirmation copy taken **from the machine** so it cannot drift from the detail screen.
- **Customer profile** gained the missing actions: `New job` and `Measure` beside WhatsApp/Call (Edit already sits in the top bar).
- **`isRealISODate`** moved to `lib/date.ts` and reused by both customer and project schemas instead of being duplicated.
- **Verified in the browser:** profile → `New job` → named "Aso-ebi refresh" → saved as **PENDING**, "received 17 Nov 2026", "due 1 Dec 2026 · In 14 days", measurement **Version 1 · inches** linked, primary `Start work`. Then `/archived` → `2026 · 2` → Reopen → confirm → toast "Two-piece suit reopened" → archive drops to **1**, and after the next pass to "Nothing archived".
- `npm run typecheck` clean · `npm test` 111/111 (was 104) · `npm run build:web` exports.

**Remaining in P5:** edit project (screen 27 — prefilled, customer locked, soft delete) and the attachments grid (29 — camera/library, caption, delete). Then P6 templates + compare.

#### 2026-11-16 (session 7) · P5 first slice — status machine, projects list, project detail

**Shipped / verified**

- **`features/projects/status.ts` + 12 tests** — the machine as data: 5 legal moves out of 25 pairs (the test asserts **every** pair, so a future edit cannot quietly open a hole), `actionsFor(status)` carrying the button copy + confirmation consequence + success toast, rework marked secondary, archived terminal. Plus `dueBucket` / `isOverdue` / `daysLate` / `pillStatus`, and closed jobs are never overdue.
- **Project hooks** — `useProject`, `useCreateProject`, `useUpdateProject`, `useSetProjectStatus`; every mutation invalidates the project lists *and* the customer cache so the customers tab's "N active jobs" badge cannot go stale.
- **Projects tab** (screen 16) — five filters (Active · All · Completed · Delivered · Archived), rows with status pill, danger accent when late, "3 days late" copy and "View details", plus skeleton / error / per-filter empty states. The list never mutates, so a mis-tap cannot change a job's state.
- **Project detail** (screens 26 + 28) — headline + pill, expected-delivery card (texture, danger accent when late), customer strip with WhatsApp, measurement version with View/Measure, description / instructions / notes, and a primary action that comes *only* from the machine. `Mark delivered` and `Archive job` open `ConfirmDialog`; after delivering, the toast carries an `Archive` action that opens the archive confirmation.
- **Verified in the browser:** `Wedding gown` walked `in_progress → completed → delivered → archived`, with the pills, the "Completed · deliver when it is collected" toast and the green "Delivered. Archive when you've handed it over." toast with its Archive shortcut. A DOM probe confirmed the archived detail renders no actions and reads `Collected 7 Nov 2026`.

**Fixed during review**

- Closed jobs still said "Overdue by 41 days" in the list and "Overdue by 11 days" on the detail. Closed rows now read `Closed 7 Oct`, and the detail reads `Collected 7 Nov 2026`.
- The archive confirmation looked like it did nothing on the first scripted run — the click had landed on the page's underlying button (same label) rather than the dialog's. Re-probed against the dialog element: the transition applies. Worth remembering for future UI tests: RN Web modals do not block synthetic events.

- `npm run typecheck` clean · `npm test` 104/104 (was 92) · `npm run build:web` exports.

**Remaining in P5:** new project (screen 25: name, linked measurement version, expected delivery, description/instructions/notes, photos, defaults to `pending`), edit (27), attachments grid (29), and the archived screen with year grouping + reopen (30). **Decision needed before 30:** the machine has no `archived →` arrow, so "reopen" needs either a new legal transition (and a matching DB trigger) or a restore-from-archive action — do not invent one in the UI.

#### 2026-11-16 (session 6) · UI/UX polish pass — reference-inspired shell and dashboard

Direction from the client: **keep the palette**, tighten the UI/UX against the supplied reference. Explicit correction recorded: the trial shows a **days count, never a percentage bar**.

**Shipped**

- **Docked deep-wine tab bar** — `tabBarTheme` token (background `primaryDeep`, active pill `primary`, cream tints). **Client correction on review:** the bar must not float — it is flush to the container's left, right and bottom edges, and the phone frame's own `overflow: hidden` + 28px radius supplies the rounded bottom corners. Active tab is a wine capsule; inactive icons/labels are cream at 66% (≈6:1 on the deep bar).
- **Linen weave** — `texture` token + `Card texture` prop: a 45° 5% hairline SVG pattern clipped to the card radius. Used on stat tiles, the subscription card and empty states.
- **Dashboard rework** — display-size greeting with a single source of truth for the studio name, avatar presence dot (`colors.online`), **subscription card with a days-left badge** (trial: "8 days left"; expired: "Read-only"), 2×2 textured stat tiles with icon discs and 34px numerals, **quick actions** (Add customer · Customers · Due), section headers with counts, delivery rows that carry the overdue accent + pill + "View details" and open the customer, celebrations count, and the stale "customer screens arrive in Phase 4" copy replaced with a working CTA.
- **Due tab** — overdue cards now lead with a numeral block (`2 / days late`), keep the danger accent and pill, and every row exposes "View details" and opens the customer.
- Gallery gained a **Paper texture** section.

**Fixed during review:** at 360px the tab label ellipsized to "Custom…" — the recurring `numberOfLines` trap, this time horizontal. Labels dropped to 10px and the active pill from 52 → 46px; verified at 360 and 430. Also on review: the Due tab printed the customer name twice for birthdays (`Adaeze Okafor` / `Adaeze Okafor · Birthday`) — `dueTitle`/`dueSubtitle` now collapse that to `Adaeze Okafor` / `Birthday`.

- `npm run typecheck` clean · `npm test` 92/92 · `npm run build:web` exports · screenshots verified at 430×932 (home, due, customers) and 360×780 (home).
- Palette untouched: only one new colour (`online` for the presence dot) plus the two surface tokens above.

#### 2026-11-16 (session 5) · P4 closed — edit, soft delete + restore; shared customer form

**Shipped / verified**

- **Extracted `features/customers/CustomerForm.tsx`** so "new" and "edit" share one implementation (fields, photo pick, duplicate warning, blur validation, sticky footer). `new.tsx` dropped from 305 → 47 lines.
- **`[id]/edit`** (screen 21) — prefilled from the stored customer, save updates the profile only, and a danger zone with `Delete customer` behind a second `ConfirmDialog`.
- **`[id]/deleted` + list footer link** — the restore half of the gate: `Recently deleted (n)` under the customers list, per-row `Restore`, empty state when there is nothing deleted.
- **`toFormValues()`** — customer → form values in local phone form, round-trip tested against the schema (3 tests). Phones come back as `+234…` with no drift.
- **Verified end-to-end in Chrome** (six screenshots): Edit → prefilled form → renamed to `Chidinma Eze-Obi` → `Save changes` → profile shows the new name → Edit → `Delete customer` → confirm sheet → back on the list at **5 customers** with `Recently deleted (1)` and the green toast → open the deleted list (name, phone, "deleted 17 Nov") → `Restore` → list empty again + `Chidinma restored` toast. Separately: `Add customer` → `Test Walk-in` → lands on a fresh profile with "Take measurements".
- `npm run typecheck` clean · `npm test` 92/92 (was 89) · `npm run build:web` exports.

**P4 gate: met.** Create · read · update · soft-delete + restore · 18-field entry with versions · history all proven in-browser. Still open, deliberately: 500-row scroll perf is unmeasured (SectionList virtualises, but no FlashList and no 500-row fixture), and the standalone `[id]/measurements` route moves to P6 where compare needs it.

**Next session — start here: P5 · Projects + status flow** (§7.2): status machine `pending → in_progress → completed → delivered → archived` with rework (`completed → in_progress`) and archive only after delivered + confirmation; `Completed` and `Delivered` as separate actions with the §4.6 confirm + toast; project filters, new project (measurement linking, date pickers), project detail/edit, archive screen, attachments grid, overdue derivation. `useProjects`, `projectKeys`, `StatusPill`, `ConfirmDialog`, `Toast` and `Sheet` already exist; the pure status machine wants Vitest coverage before the UI.

#### 2026-11-16 (session 4) · P4 hero screen — measurement entry (screen 23)

**Shipped / verified**

- **`(app)/customers/[id]/measurements/new.tsx`** — grouped fields (Upper body / Lower body / Lengths), a live `n of 18 filled` counter with a progress bar, in|cm toggle that **re-expresses** what is already typed (`convertDraft`), grey last-value ghosts with tap-to-fill, sticky `Save version N` + `Save draft`, scroll-to-first-invalid, values saved in template order, version label `Measurement v3 · v2 is current`.
- **`MeasurementInput`** — label, decimal input with unit suffix, ghost chip (`last 32 1/2"`), and eighths chips (⅛ ¼ ⅜ ½ ⅝ ¾ ⅞) shown **only while that field is focused**, so 18 rows stay compact. `addFraction` in `lib/units.ts` replaces the fraction instead of stacking it (`32 1/4` + ½ → `32 1/2`), with 5 tests.
- **Local drafts** — `features/measurements/draftStore.ts` (AsyncStorage, one per customer, 600 ms autosave, cleared when a version is saved, "Draft restored from this device" hint). A corrupt or missing draft never throws.
- **Toast fix found by screenshot:** the toast was covering the sticky `Save version 3` button. Default offset raised to `tabBarHeight + 40`, which clears both the tab bar and a ~110px form footer.
- Profile now links here (`New measurement · vN`, or `Take measurements` when empty).
- **End-to-end verified in Chrome:** profile → open entry → typed `14`, tapped ½ → `14 1/2`; saving incomplete highlighted the 5 required fields and showed "Fill 5 required fields"; completing them saved **v3**, flipped v2 into history, cleared the draft and returned to the profile with the green `Saved as v3 · v2 kept in history` toast. Re-opening the form showed the restored draft.
- `npm run typecheck` clean · `npm test` 89/89 (was 84) · `npm run build:web` exports.

**Remaining in P4:** `[id]/edit` (prefilled form, soft delete behind `ConfirmDialog`, restore from the deleted list) and a dedicated `[id]/measurements` history screen — the profile lists versions already, but compare (P6) needs its own route.

#### 2026-11-16 (session 3) · P4 screens 15, 19, 20 — customers list, new customer, profile

**Shipped / verified**

- **Customers list** (`(tabs)/customers.tsx`) rewritten on `SectionList` (virtualised for 500+ rows): sticky A–Z letter headers (`#` last, for names starting with a digit/symbol), 250 ms debounced search, 72px rows with avatar + name + local-format phone + "2 active jobs" badge, and all four states — skeleton list, error with retry, empty book, no-matches ("Add as a customer").
- **New customer** (`(app)/customers/new.tsx`, `presentation: 'modal'`): name*, phone* with live `Saves as +234…` preview, WhatsApp, email, gender chips, birthday, anniversary, notes, photo (picked + compressed to 512px via `lib/image.ts`), duplicate-number warning (G-16) instead of a block, sticky save footer, zod validation on blur, then toast → profile.
- **Customer profile** (`(app)/customers/[id].tsx`): identity, WhatsApp/Call deep links, `SegmentedTabs` (Measurements · Projects · Details) with counts, current version rendered **in template field order** and formatted by `lib/units.ts` (`32 1/2"`), version history, projects with `StatusPill`, details. Read-only: no action is shown before its route exists.
- **Bug fixed in the mock repository:** `customers.list()` returned *every* customer for any text query — `phone.replace(/\D/g,'').includes('')` is always true. Extracted `src/lib/search.ts` (`matchesCustomerQuery`) with 5 tests; it also normalises local form (`0803…`) against stored E.164 (`+234803…`), and falls back to the WhatsApp number.
- New pure modules + tests: `lib/search.ts`, `features/customers/list.ts` (sections, active-job counts, count/label copy), `features/projects/queries.ts`.
- `npm run typecheck` clean · `npm test` 84/84 (was 73) · `npm run build:web` exports · five screenshots verified at 430×932 (list, no-results, new-customer form, profile measurements, profile projects).

**Remaining in P4:** `[id]/edit` (prefilled form + soft delete via `ConfirmDialog` + restore from the deleted list), `[id]/measurements` (version list is already on the profile — needs its own screen when compare arrives in P6) and the **hero entry screen** `[id]/measurements/new` (grouped fields, fraction chips, ghost last-values, progress, unit toggle, sticky save, drafts). The profile shows no edit/measure actions until those routes exist.

#### 2026-11-16 (session 2) · P4 foundations — units, schemas, data hooks, UI primitives

**Shipped / verified**

- **`src/lib/units.ts`** + 17 tests: inches↔cm (`2.54`), eighth-inch rounding, fraction reduce/format (`32.5 → 32 1/2`), `parseMeasurement` for `32`, `32,5`, `32 1/2`, `32-1/2`, `32½`, `1/2`, `81 cm`, `32"` (rejects `321/2`), body-plausible bounds (0.5–120 in / 1–300 cm), compare deltas.
- **Validation (first use of `zod`, already a dependency):** `src/lib/forms.ts` (`FieldErrors`, `zodFieldErrors`, `firstErrorField`), `features/customers/validation.ts` (customer form → `NewCustomer`, E.164 normalisation, duplicate-phone guard, past-date rules), `features/measurements/validation.ts` (per-field parse/range, `filled of total`, required-missing count, draft ↔ unit conversion, `changedFieldIds`, `draftFromValues`). 27 tests.
- **Data hooks** (`screen → hook → repository`, ending the direct `repo.*` calls): `src/data/queryKeys.ts` + `features/customers/queries.ts` (list/detail/deleted/create/update/softDelete/restore/customerProjects) and `features/measurements/queries.ts` (versions/current/saveVersion/setCurrent/templates), with scoped invalidation.
- **Six UI primitives:** `Skeleton` (+ `SkeletonText`, `SkeletonRow`, `SkeletonList`), `Toast` (+ `ToastProvider` wired in `src/app/_layout.tsx`, action slot, live region), `SegmentedTabs` (44px, `role="tablist"`), `SearchField` (+ `useDebouncedValue` for the 250 ms search), `EmptyState`, `Sheet` + `ConfirmDialog`. Three new SVG icons (`Search`, `Close`, `Check`) — the icon set stays ~3 KB.
- **`vitest.config.ts`** adds the `@/*` → `src/*` alias so tests import the same specifiers as app code.
- Component gallery extended with all of the above, including a working toast and sheet.
- `npm run typecheck` clean · `npm test` 73/73 (was 29) · `npm run build:web` exports · visually verified in Chrome at 430×932 with 2× screenshots (skeleton, segmented tabs, search, empty/error states, toast, sheet).

**Fixed during review:** `SegmentedTabs` clipped its count (`Measurements · …`) — the same `numberOfLines` + flex-shrink trap as the tab bar. The count is now a separate caption node and the segment padding is tighter.

**Next session — start here.** The six P4 routes (§5 screens 15, 19–24), in dependency order: upgrade `(tabs)/customers` (A–Z sections, debounced search, active-job counts, loading/empty/no-results/error) → `(app)/customers/new` (modal, `Sheet`/stack `presentation: 'modal'`) → `(app)/customers/[id]` profile with `SegmentedTabs` → `[id]/edit` (soft delete + `ConfirmDialog`) → `[id]/measurements` (version list) → `[id]/measurements/new` (hero screen: grouped fields, fraction chips, ghosts, progress, unit toggle, sticky save, drafts). Compare screen stays in P6. Run `npm start` once after adding routes so `.expo/types/router.d.ts` regenerates before `npm run typecheck`.

#### 2026-11-16 · P0–P3 audited against their gates; tab-bar label clipping fixed

**Shipped / verified**

- Expo SDK 58 app in `app/`, TypeScript strict, `@/*` alias, SPA output (`web.output: "single"`), PWA manifest, `_redirects`, `vercel.json`.
- Design tokens (`src/theme/tokens.ts`), `AppFrame` (430px contract), `Screen`, component gallery at `/dev/gallery`.
- Landing (`(public)/index`); auth (`(auth)` login · register · forgot · reset, 3 mock accounts); onboarding (`(onboarding)` welcome → business → unit/template → referral → done); 5-tab shell + dashboard and read-only Customers/Projects/Due tabs. 20 screen files.
- Mock repository (`src/data/mock/mockRepository.ts` — AsyncStorage, 350–700 ms latency, expiry gate) implements the **entire** `Repository` interface: customers CRUD + `softDelete` / `restore` / `listDeleted`, `measurements.saveVersion` / `setCurrent`, projects, templates, reminders, subscription. The 18 women's/men's measurement fields already exist in `src/data/templates.ts`.
- **Fixed:** tab-bar labels were clipped on web. `Label` renders `<Text numberOfLines={1}>` → RNW sets `overflow: hidden`, and that text is a *shrinkable* flex child; the 64px bar's padding stack left 37px for 28px of icon slot + ~14px of line box, so the label shrank to 9px and lost its baseline. Padding trimmed in `(app)/(tabs)/_layout.tsx` (4/4 instead of 6/6, item padding removed). Verified by CDP geometry + 3× screenshots: 13px label box at 360×780, 430×932 and 1440×900.
- `npm run typecheck` clean · `npm test` **201/201** · `npm run build:web` exports to `dist/`.

**Known gaps — do not assume these exist** *(refreshed at P7; the live status is the BUILD STATUS box, §7.1 and the newest §7.0b entry)*

- **No CI.** `.github/` is absent and `eslint` is not installed, although `npm run lint` is scripted. No Vercel link, no preview URL. iOS/Android have never been booted on a device.
- **Shared components:** `Skeleton`, `Sheet`, `ConfirmDialog`, `Toast`, `SegmentedTabs`, `SearchField`, `EmptyState`, `SettingsSection`, `ReadOnlyBanner`, `PaywallNotice`, `MeasurementInput` all exist. Still missing: a real date picker (dates are typed or preset), drag-to-reorder (templates use ↑/↓) and list virtualisation (`FlashList`).
- `zod` is imported by every form (customers, measurements, projects, templates, business profile, WhatsApp bodies); `src/lib/units.ts` exists (in↔cm, eighths, tolerant parsing) and `src/lib/subscription.ts` / `trash.ts` hold the P7 rules.
- **Hooks layer:** customers, measurements, projects, templates, settings, subscription and WhatsApp read through react-query. The home dashboard and the Due tab still call `repo.*` inside `useFocusEffect` — P8 rewrites Due around the engine and brings Home with it.
- No `@testing-library/react-native`, no `@shopify/flash-list`, no Playwright.
- Landing has **no pricing block**; there is **no email-verification screen** (deferred to P11).
- `.tmp-shots/` is a local, git-ignored CDP harness (screenshots + `probe-p7*.js`), not part of the build.

**Next session — start here.** See the newest §7.0b entry (session 14): **P8 · Due engine, WhatsApp send + local notifications**. Remember the typed-routes gotcha: run `npm start` once after adding a route file, or `npm run typecheck` flags valid new paths as errors.

### 7.0c R2 — client-feedback round (opened 5 December 2026)

The client tested the deployed P9 demo against real tailoring work and returned **13 items**. This section is now the authority for the front end: the P9 design freeze holds everywhere the feedback did not touch, and every change below is recorded *here* rather than in a side note, because these items change the data model P10 is about to build.

**Source documents:** `CLIENT_FEEDBACK_R2_PLAN.md` (feasibility, effort, what is deliberately deferred) and `R2_2_MEASUREMENTS_SPEC.md` (the measurement re-architecture, with the approved catalogue).

#### What the client asked for, and what was agreed

| # | Request | Verdict | Where |
|---|---|---|---|
| 1 | Birthday = day + month, optional | Build | R2.1 ✅ |
| 2 | "New Job (Project)" with received / proposed start / due dates | Build | R2.1 ✅ |
| 3 | All project filters, including overdue | Build | R2.1 ✅ |
| 4 | Customer → project → view details → edit | Build (a real dead end) | R2.1 ✅ |
| 5 | **Measurements per category, no versioning** | Build — **first** | R2.2a ✅ → b–f |
| 6 | Login as the first screen | Build | R2.1 ✅ |
| 7 | Compact home header + bell + support (chat = WhatsApp first) | Build | R2.3 |
| 8 | Bottom bar → "More" hub (settings, income, community, logout) | Build (income/community = placeholders) | R2.3 |
| 9 | Labeled body-diagram modal in measurement entry | Build with #5 | R2.2f |
| 10 | Share a customer's measurements to another tailor on WhatsApp | Build in R2.2 | R2.2d |
| 11 | Bulk entry for a 100-piece order | **V2** — placeholder + design now | R2.3 |
| 12 | Catalog of work photos under More | **V2** — placeholder now | R2.3 |
| 13 | Plans Basic / Standard / Premium, menus defined by the admin | **Model + gate now**, admin UI in P14 | R2.3 |

Items 11–13 ship as inert rows with an "available on…" badge, so the intent is visible in the demo without pretending the feature exists. Why they are not MVP is argued item by item in `CLIENT_FEEDBACK_R2_PLAN.md` §4.

#### Decisions taken (these now supersede the earlier rows in this document)

| Decision | In force from now | Supersedes |
|---|---|---|
| **Measurement model** | **One editable row per (customer, category)** — saving again edits it, it never adds a version; the compare screen and the version history are deleted | P6's versioned model, §6.2, §9.4 |
| **Field definitions** | `Category` + `CategoryField` are **data**: seeded now, maintained by the admin in P14, read through the repository from day one. Values stay one `jsonb` object keyed by the immutable field id | Templates chosen at onboarding, §9.5 |
| **Gender routing** | `Category.gender` = `male` / `female` / `unisex`; the picker offers the customer's own gender plus unisex. No gender on file, or `other`, sees everything | — (new) |
| **Catalogue** | **14 garments approved**: 7 men, 6 women, *Custom / Other*. Adds `ankle`, `danshiki_length`, `shorts_length`, `kaftan_length`, `crotch_rise`. Children's garments deferred to P14 | PRD §7.1 "standard template" |
| **Celebrations** | Birthday and anniversary are `MM-DD`: no year is stored, both parts are required, 29 February reminds on 28 February | A full ISO date (§6.2) |
| **Job dates** | Date received is editable (defaults to today) and must be ≤ proposed start ≤ due; all three appear on the job and its rows | `orderReceivedAt` auto-set (§6.2) |
| **Entry point** | Login is the first screen; the landing lives at `/about` and stays the public/referral URL | landing-first navigation |
| **Existing demo data** | A `MOCK_VERSION` 4 migration files the old single measurement under **Custom / Other**, so the demo never looks empty | — (new) |
| **Diagram** | Front + back **vector SVG we draw** (no commissioned asset); hotspots are driven by `CategoryField.bodyAnchor` | — (new) |
| **Sharing** | "Share measurements" reuses the P8 WhatsApp sheet and can send to **any number** — a colleague is not a customer record | — (new) |
| **Support** | WhatsApp-first `/support` now; real in-app chat is **V3** | — (new) |

#### What this changes in the rest of this document

- **§5.2** — screens 11, 16, 19, 22, 23, 24, 25, 31 and 32 change; the compare screen is deleted; new screens are listed in §5.2a.
- **§6.2 / §6.3** — the domain types and the repository contract below now show the R2 shape.
- **§9.4 / §9.5** — the P10 schema is rewritten **before it is built**: one row per customer + category, and `categories` / `category_fields` replace `measurement_templates`.
- **§7.1** — **P6 is superseded**; P4's measurement half is re-opened; P9's signature is void for the changed screens and is re-taken after R2.2 + R2.3.
- **V1.1 register** — add *Community*, *Income tracker*, *In-app chat (V3)*, *Catalog (V2)*, *Bulk entry (V2)* and *plan entitlements + admin mapping (P14)*, each with the reason it is not MVP.

#### Build order and status

| Step | Scope | Status |
|---|---|---|
| **R2.1** | Project rows link to detail · all filters · job dates · birthday month+day · login-first | ✅ shipped (262 tests) |
| **R2.2a** | Data layer: types, 14-garment catalogue, `categories` repository, seed, hooks | ✅ **shipped 5 Dec 2026** (`de96c9c`, 280 tests) |
| **R2.2b** | Customer profile category list · chooser sheet · entry by garment (upsert) · job measurement card | ✅ **shipped** (`5be6df1`) |
| **R2.2c** | Delete versioning: compare screen + engine + tests, history block, old measurement API, onboarding to units-only, landing copy, activate the `MOCK_VERSION` 4 migration | ✅ **shipped** (`f3a8659`) |
| **R2.2d** | Share measurements on WhatsApp: `measurement_share` template, "send to another number" | ✅ **shipped** (`4818354`) |
| **R2.2e** | Settings → Categories manager (standard read-only, the tailor's own editable) | ✅ **shipped** (`1332813`) |
| **R2.2f** | Body-diagram modal, hotspots from `bodyAnchor`, front and back | ✅ **shipped** (`d4ff3ef`) |
| **R2.3** | Compact home + bell + support · "More" hub · `useFeature` plan gate + V2 placeholders | ✅ **shipped** (`c0f4fe1`) |
| **P10** | Supabase — unchanged scope, **new measurement schema** (§9.4–9.5); the category model makes it simpler than the versioned one | ⬜ **next after the re-signature** |

Estimate: **13–19 build days** of mock-data work for the whole round (quick wins ≈ 3, measurements ≈ 7–10, navigation + the plan gate ≈ 4–5½). The sequencing rule that matters: **R2.2 finishes before P10 starts**, or the measurement schema gets written twice.

**Outcome (5 Dec 2026): the round is built.** R2.1, R2.2a–f and R2.3 all shipped in one session, each as its own commit, with `npm run typecheck` clean and `npm test` at **258/258** throughout. Two things are deliberately left for the client: re-capturing the review-pack screenshots and the re-signature — both need the walkthrough in `docs/P9_DEMO_SCRIPT.md`, which now includes the R2 route.

### 7.1 Overview

| Phase | Name | Days | Gate (exit criteria) | Status |
|---|---|---|---|---|
| P0 | Foundation & repo | 2 | App runs on web + iOS + Android; CI (typecheck, lint, test) green; preview URL auto-deploys on push | ◐ web ✅ · **no CI** (`.github/` absent, `eslint` not installed) · no preview URL · native never booted |
| P1 | Design system & shell | 3 | `theme.ts`, 24 shared components, `AppFrame`, component gallery route; 430px contract verified on 5 viewports | ◐ tokens · `AppFrame` · gallery ✅ · **11 of 24 components** · 430px verified at 360 / 430 / 1440 |
| P2 | Landing + auth (mock) | 4 | Landing, pricing, login, register, forgot/reset, verify — all navigable, no dead ends | ◐ landing + 4 auth screens ✅ · **no pricing block** · **no verify screen** (P11) |
| P3 | Onboarding + dashboard | 4 | New user reaches a populated demo dashboard in <60s; skeleton/empty/populated states | ◐ onboarding + dashboard ✅ · empty/populated ✅ · **no skeleton loading states** |
| P4 | Customers + measurements | 6 | Create/read/update/soft-delete customer; measurement entry per garment with persistence | ✅ **gate re-met 5 Dec 2026 (R2.2)** — the customer half unchanged; the measurement half rebuilt per **garment**: list, chooser, entry with per-garment drafts, upsert save, clear-with-confirmation, body diagram, share. Open (not gate): 500-row perf unmeasured |
| P5 | Projects + status flow | 5 | Full status machine with confirmations; attachments; archive; overdue derivation | ✅ **gate met 17 Nov 2026** — 6-move machine (12 tests + enforced in the mock), filtered list, detail with confirmations, new/edit job, attachments grid (add/caption/remove), archive by year + reopen, overdue derivation used across home/list/detail. Open (not gate): attachments store local URIs in the mock (P12 swaps to signed URLs), 12-photo cap, project soft-delete deliberately not built (§7.0b session 9) |
| P6 | Templates + compare | 4 | Editor with reorder/rename/add/delete + validation; compare with deltas and revert | ⛔ **superseded by R2.2 (§7.0c)** — shipped and proven 17 Nov 2026 (compare 9 tests, editor, `custom_<slug>` ids, rename keeps the id), then deleted by client feedback: no versioning, no compare, and the template editor becomes the **categories manager** (R2.2e). The rename-keeps-the-id rule survives into `CategoryField` |
| P7 | Settings, paywall, referral UI | 4 | Subscription/expiry/referral/export/trash/danger screens with mock states | ✅ **gate met 26 Nov 2026** — 9 settings/route screens + paywall; read-only enforced in the UI on every write screen and in the repository; 44 new pure tests (subscription phase, 30-day trash, WhatsApp tokens, business profile). Verified in-browser incl. expired-account block and renewal. Open (not gate): export simulated until P15, notifications preference only until P8, credits stated as ₦0.00 (P13B descoped) |
| P8 | Due engine + WhatsApp + notifications | 3 | Due list correct across time-travel; WhatsApp preview + deep link; local notification scheduled | ✅ **gate met 26 Nov 2026** — engine over projects + customers (deliveries, pickups/follow-ups, birthdays, anniversaries) with studio-timezone boundaries and a +30-day clock test; Due tab + Home "Today" card; WhatsApp preview sheet driven by the six saved templates (kind → template, tokens filled, `wa.me` digits only); `expo-notifications` permission flow + nearest-20 scheduling at the saved time, with an explicit browser fallback. Open (not gate): native builds not booted here, so a scheduled notification firing on a device is still to be observed; `follow_up` currently means "completed, awaiting collection" |
| P9 | **Polish + DEMO + client sign-off** | 3 | All screens reviewed on iPhone + Android; **written sign-off** recorded; design freeze | ◐ **client pass done 5 Dec 2026; the 13 items it produced are now built (R2).** Journey 14/14 at P9 close, a11y clean, seed locked, `docs/P9_*.md` written; the demo script now includes the R2 route and the review pack needs re-capturing. **Remaining: the R2 walkthrough and the re-signature** |
| P10 | Supabase foundation & hardened schema | 5 | Migrations applied; RLS negative tests pass; buckets + policies; seed data; ERD matches §9 | ⬜ not started |
| P11 | Auth + real data wiring | 5 | Real signup/login/reset on web + native; onboarding writes business_profile; CRUD on all entities | ⬜ not started |
| P12 | Storage, images, offline outbox | 4 | Photos ≤120 KB, private access via signed URLs; offline create/sync with no duplicates | ⬜ not started |
| P13 | Payments + subscription enforcement | 5 | Paystack test-mode end-to-end; expired account blocked **at DB level**; renewal restores access | ⬜ not started |
| P13B | *Descoped:* referral credits | 3 | **Removed from the MVP baseline on 14 Nov 2026** — returns in V1.1 only if funded | ⬜ descoped |
| P14 | Admin console | 3 | Metrics correct; admin has zero PII access (proven by test) | ⬜ not started |
| P15 | Export, retention, analytics, QA | 5 | Export + purge + events; full QA matrix; a11y & perf budgets met | ⬜ not started |
| P16 | PWA release + store packaging + pilot | 5 | Live PWA on domain; EAS builds; store submissions; 3 pilot tailors onboarded | ⬜ not started |

**Legend:** ✅ gate met and proven · ◐ built, gate has the listed gap · ⛔ superseded by R2 · ⬜ not started. **P4, P5, P7 and P8 are `✅`** (P4 re-met by R2.2), **P6 is `⛔`** (superseded), **P9 is `◐`** (the R2 walkthrough and the re-signature remain). P0–P3 remain `◐` with the gaps listed above. **The R2 round is built and its steps, decisions and statuses live in §7.0c.**

**Total:** ≈ **70 working days** to pilot (~14 weeks at 5 days/week, plus review buffer), **73** if the optional referral-credit phase (P13B) is funded. The R2 feedback round adds **13–19 days** of mock-data work (it consumes front-end days, not backend ones). Of the original estimate, **P0–P9 = 38 working days (~7.5 weeks)** is the mock front end; backend, payments, QA and release are the remaining 32.

### 7.2 Detailed phases — build and test per phase

#### FRONT END (mock data) — ends with client sign-off (re-taken after R2.2 + R2.3)

**P0 · Foundation & repo — 2 days**
- *Build:* `create-expo-app` (TypeScript, expo-router), folders (`src/app`, `src/components`, `src/features`, `src/data`, `src/lib`, `src/theme`), strict tsconfig, ESLint/Prettier, jest + RNTL + Vitest configs, `.env.example` (`EXPO_PUBLIC_DATA_SOURCE=mock`), Vercel project + SPA rewrite, `public/index.html` + `manifest.webmanifest` + icons, git repo with conventional commits.
- *Test:* `npm run typecheck && npm run lint && npm test` green in CI; `expo start` opens web at 430px; Android/iOS simulators boot; Vercel preview renders.
- *Exit:* pipeline green; a phone can load the preview URL.

**P1 · Design system & shell — 3 days**
- *Build:* `theme.ts` (colors, type, spacing, radius, shadows, motion), fonts via `expo-font`, `AppFrame`/`Screen`/`AppHeader`/`TabBar`, the 24 shared components (§4.5), `/dev/gallery` route showing every variant, icon set (Lucide via `react-native-svg`).
- *Test:* gallery verified at 320, 360, 390, 430, 768, 1280 widths; no horizontal overflow; contrast assertions on token pairs; 44px targets asserted in component tests; text scaling at 130% on iOS simulator.
- *Exit:* gallery approved internally; shell numbers match §4.4 exactly.

**P2 · Landing + auth screens (mock) — 4 days**
- *Build:* landing (hero, benefits, screenshot strip, install hint, footer), pricing, legal skeletons, login, register (+ consent + referral field), forgot/reset, verify email; mock auth with three demo accounts; form validation + error states; password strength meter.
- *Test:* RNTL tests for validation rules; Playwright smoke on all 6 routes; manual keyboard open/close, autofill, wrong password, expired token.
- *Exit:* a stranger can land → register → reach onboarding with no dead end; every state demoable.

**P3 · Onboarding + dashboard — 4 days**
- *Build:* welcome carousel, business profile (logo compression preview), units + starter template, referral step, done/tour; home dashboard (stats, due today, celebrations, recent customers, trial banner); first-run empty states; guard routing.
- *Test:* unit tests for trial-day maths; component tests for logo compression (mocked manipulator); reset-to-new-user flow; Playwright register → dashboard.
- *Exit:* new user → populated dashboard in <60s; empty state is presentable.

**P4 · Customers + measurements — 6 days**
- *Build:* customers list (sections, search, 500-row perf), new/edit customer, E.164 normaliser, duplicate warning, profile with segmented tabs, **measurements by category** (R2.2b), measurement entry (§4.6) with fraction chips, ghost values, progress, drafts, **upsert save**; soft delete + restore.
- *Test:* Vitest for phone normaliser, unit conversion (in↔cm, fractions), draft merge; RNTL for the measurement form; perf: 500-customer scroll on FlashList; Playwright: create customer → save a garment's measurements → reload persists.
- *Exit:* measurement entry works one-handed on a real phone; one row per garment persists across reloads; delete/restore works.

**P5 · Projects + status flow — 5 days**
- *Build:* projects tab with filters, new project (measurement linking, date pickers), project detail, edit, status transition sheet with the full state machine, Delivered confirmation + archive reminder, archive screen, attachments grid (camera/library), overdue derivation.
- *Test:* Vitest for the status machine (all legal/illegal transitions), overdue/soon classifiers, date formatting; RNTL for confirmation dialogs; Playwright: create → complete → deliver → archive including the reminder toast.
- *Exit:* nothing can reach `archived` without passing `delivered` + confirmation; illegal transitions impossible in the UI.

**P6 · Templates + version comparison — 4 days · ⛔ superseded by R2.2**
- *Original build:* templates list, editor (add / rename / reorder / delete), field validation, compare screen with deltas and "revert as new version".
- *What survives into R2.2:* the **field editor** becomes the **categories manager** (R2.2e) — add / rename / reorder / archive, with the same rule that a field's key never moves. The compare engine, its screen and its 13 tests are deleted with versioning (R2.2c).
- *Exit (historical):* renaming a field never loses values; compare stayed readable at 18 fields.

**P7 · Settings, paywall, referral, export UI — 4 days**
- *Build:* settings hub, business profile, preferences (units/notifications), WhatsApp templates editor with token preview, subscription screen, paywall, referral card, export screen, trash, danger zone.
- *Test:* token substitution unit tests; RNTL for destructive confirmations (typed confirmation); Playwright for paywall read-only mode across all tabs.
- *Exit:* every settings screen persists in mock; an expired account is read-only everywhere with no way around it in the UI.

**P8 · Due engine, WhatsApp, notifications — 3 days**
- *Build:* due engine (deliveries, follow-ups, birthdays, anniversaries) with timezone-aware day boundaries, Due tab + dashboard card, notification permission flow, local scheduling (nearest 20), `openWhatsApp()` with 6 editable templates + preview sheet, `expo-sharing` for design images.
- *Test:* Vitest for reminder windowing, timezone and DST edges; device test that a scheduled notification fires; permission-denied fallback; URL generation (`wa.me` digits only).
- *Exit:* reminders are correct when the mock clock moves +30 days; WhatsApp opens the right number with the right text on Android and iOS.

**P9 · Polish, demo build, client sign-off — 3 days**
- *Build:* final polish (spacing, copy, transitions), seed dataset frozen, dev menu hidden behind 7 taps and excluded from production, 2-minute walkthrough video, written sign-off form.
- *Test:* full manual regression on iPhone SE (small) + iPhone 13 + Pixel 6a + Safari + Chrome; all 44 screens in every specified state; Playwright full journey; accessibility pass.
- *Exit:* **written client sign-off.** Design frozen; P10 begins.

#### BACKEND AND RELEASE — only after sign-off

**P10 · Supabase foundation & hardened schema — 5 days**
- *Build:* project (Pro plan, EU/US region chosen for latency), migrations for the hardened schema (§9), `platform_admins`, `subscription_is_active()`, views, triggers, indexes, storage buckets + policies, seed script, `create_business_profile()` RPC.
- *Test:* RLS **negative** tests with two JWT users (A cannot read/write B's rows in all 6 tables); direct `update` of `role`/credit rejected; storage path traversal rejected; expired-subscription writes rejected; migration runs from scratch on an empty DB.
- *Exit:* the negative-test SQL suite passes; no table is readable by the anon key without a policy.

**P11 · Auth + real data wiring — 5 days**
- *Build:* `supabaseRepo` implementing the same interface; signup/login/logout/reset (web + native deep link + universal links), email verification, onboarding writes, CRUD for customers/measurements/projects/**categories**, status events, soft delete/restore. The repository contract now includes the category catalogue and the measurement **upsert** (R2.2), so parity is proven on both.
- *Test:* parity suite — the same repository contract tests run against mock **and** Supabase; real-device password reset via email; two-account isolation re-run through the UI; session refresh across app backgrounding.
- *Exit:* `EXPO_PUBLIC_DATA_SOURCE=supabase` and the app behaves identically; no screen required a change.

**P12 · Storage, images, offline outbox — 4 days**
- *Build:* upload pipeline (compress → `{business_id}/{customer_id}/{uuid}.jpg` → store path + dimensions), signed URL caching (1 h) + thumbnails, orphan cleanup on delete, outbox queue with UUIDv7 ids, retry with backoff, sync indicator, conflict guard on `updated_at`.
- *Test:* 5 photos from a real phone → all ≤120 KB and load <1 s on 3G; airplane-mode create/update → reconnect → exactly one row each (no duplicates); delete customer → storage objects removed.
- *Exit:* no duplicate records after simulated flaky network; private photos unreadable by another account even with a guessed URL.

**P13 · Payments + subscription enforcement — 5 days**
- *Build:* Paystack plan, Edge Functions `start-checkout`, `verify-transaction`, `paystack-webhook` (signature verified, idempotent via `payment_events`), subscription state machine (`trialing → active → expired/cancelled`), renewal flow, webhook retry view for admins.
- *Test:* Paystack test mode: successful card, failed card, abandoned checkout, duplicate webhook delivery (idempotent), forged webhook signature (rejected); expired account: UI locked **and** direct API write rejected; renewal restores access with data intact.
- *Exit:* PRD §10.4 and §11 proven end-to-end, including the "expiry never deletes data" assertion.

**P13B · Referral credits (optional) — 3 days**
- *Build:* `credit_ledger`, balance function, credit-on-first-payment trigger, apply-at-renewal logic, referral screen wired to real data.
- *Test:* fake-referral attempts rejected; double credit prevented; balance cannot go negative; credit applied once per renewal.
- *Exit:* only if the client funds this feature; otherwise ship the share button with no ledger.

**P14 · Admin console — 3 days**
- *Build:* admin guard (`platform_admins`), overview metrics via SQL views, users list (business name, status, trial end, last active), suspend/unsuspend with reason, payments + webhook failures, plan/referral config.
- *Test:* admin account cannot select customer rows (policy test); non-admin cannot reach admin routes or RPCs; suspend blocks new writes but preserves reads/export.
- *Exit:* PRD §12 satisfied — platform oversight without private-data access.

**P15 · Export, retention, analytics, full QA — 5 days**
- *Build:* export Edge Function (CSV set + JSON per customer, zipped, signed link), purge cron (30 days), `app_events` (12 funnel events), Sentry release tagging, error/empty-state audit, accessibility fixes.
- *Test:* export round-trips (open CSV in Excel, JSON re-imports into a scratch DB); purge deletes only expired soft-deletes; analytics events fire once each; axe/contrast pass; full device matrix; 3G throttled load; 500 customers × 3,000 projects dataset.
- *Exit:* success criteria in PRD §14 are measurable from data, not opinion.

**P16 · PWA release, store packaging, pilot — 5 days**
- *Build:* production Supabase Pro + backups verified, custom domain, PWA install flow (manifest, icons, service worker, offline shell), privacy/terms live, EAS production builds (`eas build/submit`), store listings (screenshots, descriptions, privacy labels), pilot onboarding kit (WhatsApp script, 1-page guide).
- *Test:* Lighthouse mobile ≥90 performance/best-practices, PWA installable; cold install on a clean Android + iPhone; store review pre-check (icons, permissions, privacy manifest, no "empty shell" rejection risk); backup restore drill on a scratch project.
- *Exit:* PWA live, both builds submitted, **3 pilot tailors onboarded** and the PRD §14 pilot metrics started.

---

## 8. TESTING STRATEGY

### 8.1 Test pyramid (what gets automated, what stays manual)

| Level | Tool | What it covers | When |
|---|---|---|---|
| Unit (fast, many) | Vitest | Units & fraction maths, phone normalisation, date/reminder windows, timezone, templates schema, status machine, money/credit maths, token substitution | every phase |
| Component | `jest-expo` + RNTL | Forms, validation, dialogs, empty/error/skeleton states, accessibility labels, measurement input behaviour | every phase |
| Repository contract | Vitest (shared suite) | The same tests run against `mockRepo` and `supabaseRepo` — guarantees parity | P11 |
| Web E2E | Playwright (mobile viewport 390×844) | Landing → register → onboarding → customer → measurement → project → deliver → archive → paywall; deep links; refresh-on-route (SPA fallback) | P2 onward, every PR |
| Native E2E (optional) | Maestro | Login, create customer, save measurement, WhatsApp hand-off | P16 |
| Database security | SQL test script (two JWTs) | Isolation, admin escalation, storage path traversal, expired-subscription writes, soft-delete leakage | P10, re-run in P13/P15 |
| Payments | Edge Function tests + webhook replay | Signature verification, idempotency, state transitions | P13 |
| Manual device matrix | Real phones | iPhone SE / 13 / 15, Pixel 6a, low-end Android (2 GB RAM), Safari + Chrome | P9, P15, P16 |

### 8.2 Mandatory test cases (write these before the feature is "done")

1. Tailor B cannot read, write, delete or guess-URL any of Tailor A's customers, measurements, projects, photos.
2. A user cannot change their own `role` or `referral_credit_balance`.
3. Expired subscription: create/update rejected by **Postgres**, not just the UI; reads and export still work; renewal restores everything.
4. One measurement per customer + garment: a second save **updates** the row (no duplicate), and the unique key is business-scoped so two businesses cannot collide.
5. A measurement `data` object with a key that is not a `category_fields.key` of that category is rejected by the trigger; an archived field keeps its value in `data` but never appears in the form.
5a. Category isolation: a tailor cannot edit a `business_id is null` standard category (the mock raises `read_only`; P10 must reject it), and cannot see another tailor's own category or field.
6. `archived` is unreachable without `delivered` + a confirmation; archived items remain visible to their owner.
7. Offline create/update → reconnect → exactly one record (idempotency), with no lost edits.
8. Photo upload: ≤120 KB, private, wrong-business path rejected, deleted-with-parent.
9. Phone `0803 123 4567` → `+2348031234567` → `wa.me/2348031234567` (and the same for `+234…`, `234…`, with spaces/dashes).
10. Duplicate webhook delivery credits/activates exactly once.
11. Reminder boundaries: due yesterday = Overdue; due today = Today; due in 7 days = This week; birthday 29 Feb handled.
12. Renewal after 40 days of expiry shows all historical measurements (PRD §10.4).

### 8.3 Definition of Done (every phase)

- [ ] Feature works on web (390px), iOS and Android.
- [ ] Loading, empty, error and offline states implemented, not stubbed.
- [ ] Typecheck, lint, unit and component tests green; E2E for the phase's main journey.
- [ ] Accessibility: 44px targets, labels, contrast, 130% text scaling verified.
- [ ] Copy reviewed (no placeholder text, no "lorem", no "TODO").
- [ ] Analytics events for the phase fire once (from P15; instrumented earlier behind a no-op).
- [ ] Deployed preview URL shared with the client.
- [ ] No screen exceeds 430px; no horizontal scroll; back behaviour correct.

### 8.4 Performance and quality budgets

| Metric | Budget | Measured on |
|---|---|---|
| Initial JS (web, gzip) | ≤1.5 MB (target 900 KB) | `expo export -p web` + bundle analyser |
| LCP / TTI (web) | ≤2.5 s / ≤3.5 s | Moto G-class, 4G, throttled 3G check |
| Screen transition | ≤200 ms | device profiling |
| List scroll | ≥55 fps at 500 customers | FlashList + dev perf monitor |
| DB query (p95) | ≤150 ms | Supabase logs, from Lagos to chosen region |
| Photo payload | ≤120 KB, ≤800 px wide | upload inspector |
| Native cold start | ≤2.5 s | Pixel 6a / iPhone 13 |
| Crash-free sessions | ≥99.5% | Sentry (from P1) |
| Report/Export (3,000 projects) | ≤20 s | Edge Function timing |

Region note: pick the Supabase region with the lowest round-trip to Lagos (typically `eu-west-1`/`eu-central-1`), and **measure it before P16** rather than assuming. Mobile-first means latency perception is dominated by photos — hence the image budget.

### 8.5 Device matrix

| Class | Devices | Why |
|---|---|---|
| Small iPhone | iPhone SE (2nd/3rd gen), 375×667 | Smallest realistic viewport; keyboard overlap |
| Modern iPhone | iPhone 13 / 15 | Notch + safe areas + dynamic type |
| Android mid | Pixel 6a | Reference Android |
| Android low-end | 2 GB RAM, Android 10/11 | Real target market: slow CPU, camera compression time |
| Web | Chrome Android, Safari iOS, Chrome desktop (430 frame), Edge | PWA install, SPA refresh, `wa.me` hand-off |
| Tablet | iPad 768 (frame mode only) | Confirms the centred shell, not a tablet layout |

### 8.6 Analytics events (measurable success criteria)

`app_open` · `signup_started` · `signup_completed` · `business_profile_saved` · `template_selected` · `first_customer_created` · `first_measurement_saved` · `first_project_created` · `project_delivered` · `whatsapp_share` · `paywall_viewed` · `payment_succeeded`

Properties are counts/booleans only — **no customer names, phone numbers or photos**. `time_to_first_project = first_project_created.created_at − signup_completed.created_at` answers PRD §14's "80% within 10 minutes" directly. Note that with local notifications the app should log `reminder_opened` to prove reminders actually drive return visits.

---

## 9. BACKEND DELTA SPEC (the hardened version to build in P10–P15)

Everything below is a **change to the Master Build Spec's Section 2**, not a replacement for its spirit. Apply in this order; each block is idempotent.

### 9.1 Separate admins from businesses; make money columns unwritable

```sql
-- 1. role moves out of the user-writable row
alter table public.business_profiles drop column if exists role;
alter table public.business_profiles drop column if exists referral_credit_balance;

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.platform_admins enable row level security;
-- intentionally NO policies: only service_role touches this table

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.platform_admins a where a.user_id = auth.uid()) $$;

-- 2. column-level grants: the client may update profile fields, nothing else
revoke update on public.business_profiles from authenticated;
grant update (business_name, logo_url, phone_number, whatsapp_number, email,
              social_media, business_address, registration_info, preferred_unit, updated_at)
  on public.business_profiles to authenticated;
```

Credit balances, if built at all (P13B), live in an append-only `credit_ledger` with **no** client grants; balances are computed by a `SECURITY DEFINER` function.

### 9.2 Enforce the subscription lockout in Postgres

```sql
create or replace function public.current_business_id()
returns uuid language sql stable security definer set search_path = public
as $$ select id from public.business_profiles where user_id = auth.uid() limit 1 $$;

create or replace function public.subscription_is_active(p_business_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions s
     where s.business_id = p_business_id
       and ( (s.status = 'trialing' and s.trial_ends_at > now())
          or (s.status = 'active'   and (s.current_period_end is null or s.current_period_end > now())) )
  );
$$;

create or replace function public.assert_subscription_active(p_business_id uuid)
returns void language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.subscription_is_active(p_business_id) then
    raise exception 'subscription_expired' using errcode = 'P0001';
  end if;
end $$;
```

Every writable table gets **split policies** instead of the single `for all` policy:

```sql
-- repeat the pattern for customers, measurements, customer_projects,
-- categories, category_fields, project_attachments
drop policy if exists "Users can CRUD own customers" on public.customers;

create policy customers_read on public.customers
  for select to authenticated using (business_id = public.current_business_id());

create policy customers_insert on public.customers
  for insert to authenticated
  with check (business_id = public.current_business_id()
              and public.subscription_is_active(business_id));

create policy customers_update on public.customers
  for update to authenticated
  using (business_id = public.current_business_id()
         and public.subscription_is_active(business_id))
  with check (business_id = public.current_business_id());
```

Result: expired users keep **read + export** (PRD §10.4 says records must survive), but every write fails at the database — the paywall can no longer be bypassed.

### 9.3 Private storage buckets with path-scoped policies

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('customer-media', 'customer-media', false, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-assets', 'business-assets', false, 2097152,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- path convention: {business_id}/{customer_id}/{uuid}.jpg
create policy media_read on storage.objects for select to authenticated
  using (bucket_id in ('customer-media','business-assets')
         and (storage.foldername(name))[1] = public.current_business_id()::text);

create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('customer-media','business-assets')
              and (storage.foldername(name))[1] = public.current_business_id()::text);

create policy media_update on storage.objects for update to authenticated
  using (bucket_id in ('customer-media','business-assets')
         and (storage.foldername(name))[1] = public.current_business_id()::text);

create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id in ('customer-media','business-assets')
         and (storage.foldername(name))[1] = public.current_business_id()::text);
```

Serve photos as **signed URLs (1 hour)** and store only the path in the database. Never construct public URLs. The `{business_id}` first folder is what makes the policy a one-liner.

### 9.4 One measurement per customer + category (rewritten by R2 — no versions)

The versioned model of 14 Nov 2026 was **deleted by client feedback** (§7.0c). The rule is now the one a tailor states: *a customer has one current measurement per garment*, and saving again corrects it.

```sql
create table public.measurements (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id),
  customer_id uuid not null references public.customers(id) on delete cascade,
  category_id uuid not null references public.categories(id),
  data        jsonb not null default '{}'::jsonb,     -- { "chest": 40, "waist": 34.5 }
  unit        text  not null default 'inches' check (unit in ('inches','cm')),
  notes       text,
  updated_at  timestamptz not null default now(),
  unique (business_id, customer_id, category_id),     -- the "one editable measurement" rule
  check (jsonb_typeof(data) = 'object')
);

create index measurements_data_gin on public.measurements using gin (data);  -- only if value search is added
```

The unique key **is** the design: an upsert (`on conflict (business_id, customer_id, category_id) do update`) cannot produce two "current" rows, so there is no `is_current` flag to keep in sync and no partial index to defend. A `before insert or update` trigger rejects any `data` key that is not a `category_fields.key` of that category, so a buggy client cannot write `{"chest ": 40}` and quietly split the data.

Nothing historical is lost by dropping versions: a field that is archived leaves the form but its value stays in `data`, and the old single demo measurement is migrated into *Custom / Other* (§7.0c).

**Impact on P10:** the phase now creates one table instead of two, and its RLS negative tests assert that two nearly identical writes from different businesses do not collide (the unique key is business-scoped).

### 9.5 Categories and fields: relational definitions, JSONB values

The versioned template JSONB of 14 Nov 2026 is **not built**: definitions became rows, so the admin can add, rename, reorder and archive a field without a migration or a deploy. The mock has shipped this shape since R2.2a (`src/data/categories.ts` maps 1:1 onto these two tables).

```sql
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id),   -- NULL → platform standard, admin-owned
  name        text not null,
  gender      text not null default 'unisex' check (gender in ('male','female','unisex')),
  sort_order  int  not null default 0,
  archived_at timestamptz,
  created_at  timestamptz not null default now()
);

create table public.category_fields (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  business_id uuid references public.businesses(id),  -- NULL → standard field
  key         text not null,                          -- IMMUTABLE: 'chest', 'custom_collar_stand'
  label       text not null,                           -- editable: 'Chest'
  field_group text not null default 'upper',
  value_type  text not null default 'number' check (value_type in ('number','text')),
  unit        text check (unit in ('inches','cm')),
  required    boolean not null default false,
  body_anchor text,                                   -- drives the R2.2f body diagram
  sort_order  int not null default 0,
  archived_at timestamptz,
  unique (category_id, key)
);
```

**Golden rule (unchanged in spirit):** `key` is the permanent key stored inside every measurement's `data`; `label` is only what the tailor reads. Renaming "Bust" to "Chest" must **not** change `key` — that is exactly what keeps saved numbers attached after a category edit. A field that holds values is never hard-deleted: `archived_at` hides it from the form and keeps the number.

**Isolation without extra work** — every row carries `business_id`, and `null` means "platform standard":

```sql
alter table public.categories      enable row level security;
alter table public.category_fields enable row level security;

create policy categories_read on public.categories for select
  using (business_id is null or business_id = public.current_business_id());

create policy categories_write on public.categories for all
  using (business_id = public.current_business_id())
  with check (business_id = public.current_business_id());
-- the same pair on category_fields; measurements stays business_id-only both ways
```

A tailor therefore reads the standard catalogue **and** their own garments, writes only their own, and cannot see another tailor's fields even by calling the API directly. The admin writes the `business_id is null` rows with the service role in P14 — never through a client policy — which is the same rule the mock already enforces with its `read_only` error.

**Seeded standard catalogue — approved 5 December 2026** (`business_id null`, `sort_order` 1..14, first six fields of each `required`):

| Garment | Gender | Fields |
|---|---|---|
| Long-sleeve tee | male | neck, shoulder, chest, sleeve_length, bicep, wrist, shirt_length |
| Short-sleeve tee | male | neck, shoulder, chest, sleeve_length, shirt_length |
| Polo | male | neck, shoulder, chest, waist, sleeve_length, shirt_length |
| Trouser | male | waist, hip, crotch_rise, thigh, knee, trouser_length, inseam, ankle |
| Danshiki | male | neck, shoulder, chest, sleeve_length, waist, hip, danshiki_length |
| Suit (two-piece) | male | neck, shoulder, chest, waist, hip, sleeve_length, bicep, wrist, jacket_length, thigh, knee, trouser_length, inseam, crotch_rise |
| Shorts | male | waist, hip, thigh, inseam, shorts_length |
| Gown / dress | female | bust, under_bust, waist, hip, shoulder, sleeve_length, back_length, front_length, gown_length |
| Blouse / top | female | bust, waist, shoulder, sleeve_length, neck, top_length |
| Skirt | female | waist, hip, skirt_length |
| Trouser | female | waist, hip, crotch_rise, thigh, knee, trouser_length, inseam, ankle |
| Kaftan / abaya | female | bust, waist, hip, shoulder, sleeve_length, kaftan_length |
| Two-piece suit | female | bust, waist, hip, shoulder, sleeve_length, jacket_length, skirt_length, trouser_length, crotch_rise |
| Custom / Other | unisex | *(empty — the tailor adds fields; home of migrated data and of school uniforms until P14)* |

Five field keys are **new** in this round — `ankle`, `danshiki_length`, `shorts_length`, `kaftan_length`, `crotch_rise`. Every other key already existed in the P6 templates, so no saved number changes meaning. Groups stay `upper` / `lower` / `length` / `custom`; the default unit follows `business_profiles.preferred_unit`, and each measurement row stores the unit it was entered in, so historical values never silently change meaning.

### 9.6 Atomic, fraud-resistant onboarding with a referral code

```sql
create or replace function public.create_business_profile(
  p_business_name text,
  p_whatsapp text,
  p_email text default null,
  p_logo_url text default null,
  p_unit text default 'inches',
  p_referral_code text default null
) returns public.business_profiles
language plpgsql security definer set search_path = public as $$
declare
  v_code text; v_attempt int := 0; v_row public.business_profiles; v_referrer uuid;
begin
  if exists (select 1 from public.business_profiles where user_id = auth.uid()) then
    raise exception 'profile_exists';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := 'DIOKS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
    begin
      insert into public.business_profiles
        (user_id, business_name, whatsapp_number, email, logo_url, preferred_unit, referral_code)
      values (auth.uid(), p_business_name, p_whatsapp, p_email, p_logo_url, p_unit, v_code)
      returning * into v_row;
      exit;
    exception when unique_violation then
      if v_attempt >= 5 then raise; end if;
    end;
  end loop;

  insert into public.subscriptions (business_id, status, trial_ends_at)
  values (v_row.id, 'trialing', now() + interval '14 days');

  if p_referral_code is not null then
    select id into v_referrer from public.business_profiles
     where referral_code = upper(trim(p_referral_code)) and id <> v_row.id;
    if v_referrer is not null then
      insert into public.referral_rewards
        (referrer_business_id, referred_business_id, credit_amount, status)
      values (v_referrer, v_row.id, 500, 'pending_payment')
      on conflict (referred_business_id) do nothing;
    end if;
  end if;

  return v_row;
end $$;

revoke all on function public.create_business_profile(text,text,text,text,text,text) from public;
grant execute on function public.create_business_profile(text,text,text,text,text,text) to authenticated;
```

Why this matters: the client can no longer choose its own `referral_code`, cannot insert a rewards row, and cannot link itself to an arbitrary referrer. The reward also stays `pending_payment` until an Edge Function sees a real successful payment (P13B).

### 9.7 Reminders model (PRD §8.4, §6.3 — previously missing)

```sql
alter table public.business_profiles
  add column if not exists timezone text default 'Africa/Lagos',
  add column if not exists reminder_prefs jsonb default '{"delivery_days_before":[3,1],"celebrations":true,"time_of_day":"08:00"}'::jsonb;

alter table public.customer_projects
  add column if not exists follow_up_at date,
  add column if not exists archived_at timestamptz;
```

- **Source of truth:** a client-side `buildDueItems()` selector over projects + customers (deliveries, follow-ups, birthdays, anniversaries) computed in the business timezone. It works on web, native and offline, and is unit-tested against boundary cases.
- **Native enhancement:** schedule local notifications for the nearest 20 due items, re-scheduling whenever the app opens or data changes.
- **Web:** a "Due today" card + badge; no false promise of background alerts (see C3).
- **No auto-archive** ever: `archived_at` is only set by an explicit user action.

### 9.8 Payments: the only source of truth for subscription state

```sql
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  provider text not null default 'paystack',
  provider_ref text not null unique,          -- transaction reference
  amount_kobo integer not null,
  currency text not null default 'NGN',
  status text not null check (status in ('pending','success','failed','refunded')),
  paid_at timestamptz,
  raw jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'paystack',
  event_id text not null unique,              -- webhook idempotency key
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  status text not null default 'received' check (status in ('received','processed','ignored','failed')),
  created_at timestamptz not null default now()
);

alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
create policy payments_owner_read on public.payments
  for select to authenticated using (business_id = public.current_business_id());
-- no client insert/update on either table; only Edge Functions (service role)
```

Webhook handler order (always): verify the `x-paystack-signature` HMAC → insert into `payment_events` (`on conflict (event_id) do nothing`; if 0 rows affected, **return 200 and stop**) → verify the transaction with Paystack's API → upsert `payments` → update `subscriptions` (`status='active'`, `current_period_end = now() + interval '1 year'`) → mark the event processed. Never trust amounts or plan names coming from the client.

### 9.9 Data export (PRD §10.5)

Edge Function `export-data`: verify JWT → resolve `business_id` → read with the service role → build a ZIP (`customers.csv`, `measurements.csv`, `projects.csv`, `attachments.csv`, plus `json/customer-<id>.json`) → upload to an `exports` bucket → return a 24-hour signed URL. Export must work for an **expired** subscription too (data ownership beats lockout): allow reads, deny new work.

### 9.10 Admin metrics without PII access

Admin RPCs (`security definer`, gated by `is_platform_admin()`) return aggregates only:

```sql
create or replace function public.admin_metrics()
returns json language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'not_authorized'; end if;
  return json_build_object(
    'businesses',       (select count(*) from public.business_profiles),
    'trialing',         (select count(*) from public.subscriptions where status = 'trialing'),
    'active',           (select count(*) from public.subscriptions where status = 'active'),
    'expired',          (select count(*) from public.subscriptions where status = 'expired'),
    'trials_ending_7d', (select count(*) from public.subscriptions
                          where status = 'trialing' and trial_ends_at between now() and now() + interval '7 days'),
    'revenue_30d_kobo', (select coalesce(sum(amount_kobo),0) from public.payments
                          where status = 'success' and paid_at > now() - interval '30 days')
  );
end $$;
```

No policy grants admins `select` on customers, measurements, projects, attachments or storage objects — that is how PRD §12 becomes true rather than aspirational.

### 9.11 Indexes, triggers and hardening

```sql
create index if not exists idx_customers_business    on public.customers (business_id, created_at desc);
create index if not exists idx_customers_phone       on public.customers (business_id, phone_e164);
create index if not exists idx_customers_deleted     on public.customers (business_id, deleted_at);
create index if not exists idx_measurements_customer on public.measurements (business_id, customer_id);
create index if not exists idx_categories_business    on public.categories (business_id, sort_order);
create index if not exists idx_projects_business     on public.customer_projects (business_id, status, expected_delivery_date);
create index if not exists idx_projects_due          on public.customer_projects (business_id, expected_delivery_date)
  where status in ('pending','in_progress','completed');
create index if not exists idx_attachments_project   on public.project_attachments (project_id, sort);

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
-- attach to business_profiles, customers, categories, category_fields,
-- customer_projects, project_attachments, subscriptions
```

Also: `set search_path = public` on every function (done above), `pg_cron` for the purge, and column-level grants wherever a column must never be client-writable.

### 9.12 Offline idempotency (client + schema)

- Client generates **UUIDv7** primary keys before the network call; inserts use `on conflict (id) do nothing`.
- Tables that need non-PK idempotency (status changes, attachment uploads) gain `client_mutation_id text unique` (nullable).
- Outbox row: `{ id, entity, op, payload, attempts, next_attempt_at, state }` in AsyncStorage (native) / IndexedDB via AsyncStorage (web); backoff 2s → 4s → 8s, max 5 attempts, then a visible "failed — retry" row.
- Conflict rule: last write wins **only** if the incoming `updated_at` is newer; otherwise show "changed on another device" rather than overwriting silently.

### 9.13 New tables and triggers (DDL)

```sql
-- phone normalisation
alter table public.customers add column if not exists phone_e164 text;
update public.customers set phone_e164 = phone_number where phone_e164 is null;

-- project media (replaces the design_photos text[] array)
create table if not exists public.project_attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.customer_projects(id) on delete cascade,
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  kind text not null check (kind in ('photo','reference','wa_screenshot','voice')),
  storage_path text not null,
  caption text,
  width integer, height integer,
  sort integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- immutable status history
create table if not exists public.project_status_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.customer_projects(id) on delete cascade,
  business_id uuid not null references public.business_profiles(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now()
);

create or replace function public.log_project_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into public.project_status_events
      (project_id, business_id, from_status, to_status, changed_by)
    values (new.id, new.business_id, old.status, new.status, auth.uid());
  end if;
  return new;
end $$;

create trigger trg_log_project_status after update of status on public.customer_projects
  for each row execute function public.log_project_status();

-- funnel analytics (no PII)
create table if not exists public.app_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.business_profiles(id) on delete cascade,
  event text not null,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
```

Enable RLS on all three and reuse the split-policy pattern from §9.2 (`business_id = public.current_business_id()`; attachments additionally require an active subscription for insert/update). `app_events` accepts inserts from `authenticated` but is readable only through admin RPCs.

### 9.14 Schema change summary (delta from the Master Build Spec)

| Table | Change |
|---|---|
| `business_profiles` | drop `role` and `referral_credit_balance`; add `timezone`, `reminder_prefs`; column-level update grants |
| `platform_admins` | **new** — admin identity, service-role only |
| `customers` | add `phone_e164` (indexed); keep `phone_number` for display; `deleted_at` + filtered views |
| `measurements` | **rewritten by R2** — one row per `(business_id, customer_id, category_id)` with `data jsonb`; no versions, no `is_current`. The old `customer_measurements` table is never created |
| `categories`, `category_fields` | **rewritten by R2** — replace `measurement_templates`; `business_id null` = platform standard; the 14-garment catalogue is seeded |
| `customer_projects` | add `follow_up_at`, `archived_at`; replace `design_photos` with attachments |
| `project_attachments` | **new** — kind, caption, sort, width/height, storage_path, soft delete |
| `project_status_events` | **new** — append-only transitions |
| `payments`, `payment_events` | **new** — Paystack, idempotent |
| `app_events` | **new** — 12 funnel events |
| `credit_ledger` | **new** — only if P13B is funded |
| Storage | 2 private buckets + 4 path-scoped policies |
| Functions | `current_business_id`, `subscription_is_active`, `assert_subscription_active`, `validate_measurement_keys` (trigger), `create_business_profile`, `is_platform_admin`, `admin_metrics`, `purge_deleted_records` |
| Views | `v_customers`, `v_projects` (deleted filtered), `v_due_projects` |

---

## 10. DECISIONS REQUIRED (with a recommended default so nothing blocks)

| ID | Decision | Recommended default | Blocks |
|---|---|---|---|
| D-01 | Brand palette + wordmark | **Superseded 26 Nov 2026:** client emblem + `#0C7A1B` logo green, forest ink `#16301B`, ivory `#F8F7F2`, mint `#E5F3E6`; hero is a blended photograph (§4.2). The wine `#7B2D43` selection of 14 Nov is kept here for history only | done |
| D-02 | Typeface | Plus Jakarta Sans (OFL); Fraunces on landing only | P1 |
| D-03 | MVP price + billing period | ₦2,500/month or ₦24,000/year (2 months free), 14-day trial | P13 only |
| D-04 | Payment provider | Paystack (NGN, local cards, transfers, USSD) | P13 |
| D-05 | Referral credits in MVP? | **No** — ship the code + share button, defer ledger/payouts (P13B) | P13B |
| D-06 | Google/Apple sign-in | Neither in MVP (email + password) | P11 |
| D-07 | Export formats | CSV set + JSON per customer, zipped | P15 |
| D-08 | Recently-deleted retention | 30 days, then purge (export offered first) | P15 |
| D-09 | Admin permissions | Aggregates + suspend/unsuspend only; no PII | P14 |
| D-10 | Photo budget | ≤800 px wide, 70% JPEG, ≤120 KB | P12 |
| D-11 | Default unit | Inches (Nigeria), switchable per business | P3 |
| D-12 | Notification strategy | Local notifications on native; in-app Due list on web; push in V1.1 | P8 |
| D-13 | WhatsApp message copy | 6 templates drafted in P8 for your approval | P8 |
| D-14 | Accounts ownership | DIOKS TAILORS owns Vercel, Supabase, Paystack, Apple, Google accounts | P16 |
| D-15 | Privacy/terms + DPA | NDPR-aligned drafts reviewed by you before P16 | P9/P16 |
| D-23 | **Measurement model** (client feedback, 5 Dec 2026) | **One editable measurement per customer + garment**; no versions, no compare screen; the category list is data, not a hard-coded screen | P10 | **decided — R2.2a built** |
| D-24 | **Standard catalogue** | 14 garments (7 men · 6 women · *Custom / Other*); adds `ankle`, `danshiki_length`, `shorts_length`, `kaftan_length`, `crotch_rise`; children's garments in P14 | R2.2 / P14 | **decided — R2.2a built** |
| D-25 | **Celebrations** | Birthday + anniversary are `MM-DD`: no year stored, both parts required, 29 Feb reminds on 28 Feb | P8 / P11 | **decided — R2.1 shipped** |
| D-26 | **Job dates** | Date received editable (defaults today) and ≤ proposed start ≤ due | P5 / P11 | **decided — R2.1 shipped** |
| D-27 | **First screen** | Login; the landing becomes `/about` and stays the public/referral URL | P2 / P11 | **decided — R2.1 shipped** |
| D-28 | **Support, chat, bulk entry, catalog** | WhatsApp-first `/support` now; real chat in **V3**; Bulk entry and Catalog shipped as **placeholders** on the More hub | R2.3 | pending R2.3 |

> **SMS / WhatsApp wishes** (your new question — monthly SMS vs 1-tap WhatsApp) is analysed separately in `DIOKS_Tailors_MVP_Scope_Deferrals_and_V1.1.md` §3, with decisions **D-16 … D-21**. Short answer: WhatsApp 1-tap in the MVP (free, personal, replies come back to the tailor), SMS as a **paid V1.1 add-on**, occasion-based instead of monthly, and no fully-automated sending before V2.
>
> **Status 14 Nov 2026 — approved:** D-01, D-02 and D-04 … D-15 stand as recommended; D-16 … D-21 approved per §8 of the register. **D-03 (price) remains a placeholder at ₦2,500/month** — it is needed before P13 and blocks nothing earlier.

---

## 11. RISK REGISTER

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Tailors find measurement entry slower than a notebook | Medium | **High** | The 90-second test (§4.1); fraction chips + ghost last-values; pilot with 3 real tailors at P9 **before** backend spend |
| App Store rejection as a "repackaged website" (Apple 4.2) | Medium | High | Native build with camera, offline, notifications, sharing — not a WebView wrapper; submit after P16 native features |
| Supabase Free project pauses / has no backups | High if unpaid | **High** | Pro plan before pilot; backup restore drill in P16 |
| WhatsApp Business app cannot be forced from a link | Certain | Low | Documented limitation; `wa.me` always works; message copy sets context |
| No background alerts on the web PWA | Certain | Medium | In-app Due card + badge; encourage native install; push in V1.1 |
| Referral/payment fraud (fake signups, forged webhooks) | Medium | Medium | Server-side RPC, signature verification, idempotency, credit only after verified payment — or defer referrals |
| Offline duplicates / lost edits | Medium | **High** | UUID PKs, outbox, idempotent writes, conflict guard, explicit test case #7 |
| Design drift during backend wiring | High | Medium | Design freeze at P9; change notes with estimates |
| Timeline slip from feedback loops | Medium | Medium | Phase gates + weekly deployed previews; P0–P9 is independently valuable |
| Currency/pricing changes | Medium | Low | Price in DB/config, never hardcoded in the app |
| Data-loss incident (the product's core promise) | Low | **Fatal** | Writes via functions, daily backups, export, purge discipline, restore drill |
| Device variability (low-end Android camera/compression) | Medium | Medium | Low-end device in the matrix; compression off the main thread; server-side size caps |

---

## 12. TRACEABILITY (PRD → screen → phase → proof)

| PRD requirement | Screens | Phase | Proof |
|---|---|---|---|
| §5.1 Register/login/recover | 4–8 | P2, P11 | Password reset on a real device; locked-out state |
| §5.2 Business profile | 10, 33 | P3, P11 | Profile saved; logo ≤120 KB |
| §6.1–6.2 Customers | 15, 19–21 | P4, P11 | Create/search/open/delete/restore |
| §7.1–7.2 Categories & fields | 31, 32 (+ category chooser) | R2.2a–e, P11/P14 | Renaming a field never moves a saved number; standard rows are read-only to tailors |
| §7.3–7.4 Measurements by garment & retrieval | 22, 23 | R2.2b, P11 | Test #4 and #5 (upsert + key validation) |
| §6.3 Celebrations (month + day) | 19, 17 | R2.1, P8 | 29 Feb resolves to 28 Feb; no year stored |
| §8.1–8.3 Projects & statuses | 16, 25–28 | P5, P11 | Test #6 |
| §8.4 Delivery + archive reminder | 17, 28 | P5, P8 | Deliver → toast → archive manually |
| §9 WhatsApp access/sharing | 17, 20, 26 | P8 | Test #9 on both platforms |
| §10.1 Secure storage | all media | P12 | Test #8 |
| §10.2 Account recovery | 7 | P11 | New device sign-in shows all data |
| §10.3 Privacy isolation | all | P10 | Test #1 (two JWTs) |
| §10.4 Expiry ≠ deletion | 36, 41 | P13 | Test #3 and #12 |
| §10.5 Export/delete | 38–40 | P15 | Export opens in Excel; purge respects the window |
| §11 Subscription/trial | 36, 41 | P7, P13 | Trial countdown; renewal restores access |
| §12 Admin | 42–44 | P14 | Admin cannot select customer rows |
| §14 Success criteria | 14, 17 | P15 | Event funnel + time-to-first-project |
| §15 Non-functional | all | all | §8.4 budgets, device matrix, §4.7 accessibility |

---

## 13. FIRST FIVE WORKING DAYS (if approved today)

| Day | Action | Output you can open on your phone |
|---|---|---|
| 1 | Confirm D-01…D-05; create repo + Expo SDK 58 project; Vercel preview; lock tokens | Green pipeline + preview URL |
| 2 | `theme.ts`, `AppFrame`, `Screen`, `AppHeader`, `TabBar`; verify the 430px shell on 5 viewports | The phone shell itself |
| 3 | Buttons, fields, cards, pills, avatars, skeletons, sheets, toasts + `/dev/gallery` | Component gallery link |
| 4 | Landing page (hero, benefits, screenshots, install hint) + pricing | Landing page live |
| 5 | Login, register, forgot/reset with mock accounts + all validation states | Auth flow demoable end-to-end |

**What I need from you to start:** approval of this plan, decisions D-01…D-05, the logo/wordmark file (or permission to design one), and confirmation that the 430px phone-only contract is final.

---

### Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 14 Nov 2026 | Initial audit, design system, 44-screen IA, mock-data architecture, 17-phase plan, hardened backend delta spec |
| 1.1 | 26 Nov 2026 | P9 engineering complete: journey test, a11y audit, 38 captured screens, seed frozen by a dataset test, sign-off documents |
| 1.2 | 5 Dec 2026 | **R2 client-feedback round absorbed (§7.0c).** Measurement model replaces versioning with one row per customer + garment; templates become admin-maintained **categories** with a 14-garment catalogue; birthday/anniversary become `MM-DD`; job dates, project filters and login-first shipped (R2.1); §5.2 screens amended + §5.2a; §6.2/§6.3 rewritten; §9.4/§9.5 backend delta rewritten before P10; decisions D-23…D-28; P6 superseded, P4 re-opened, P9 signature to be re-taken |























