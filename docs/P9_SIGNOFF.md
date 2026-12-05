# P9 · Client sign-off — mock-data front end

**Product:** DIOKS FashionSuite · **Company:** DIOKS TAILORS
**Build under review:** Phase 0–8 mock front end · commit `PENDING_SHA` · Expo SDK 58 web export
**Reviewer:** ______________________  **Date:** ____________

> This is the design-freeze gate from `DIOKS_FashionSuite_Design_and_Dev_Plan.md` §7.2 (P9). Backend work
> (P10 Supabase, P11 real data, P13 payments) does not start until this form is signed.

> **⚠️ Re-signature required — R2 round (5 Dec 2026).** The client tested the P9 build and returned 13 items,
> all recorded in the plan's **§7.0c**. Those items changed these screens: **sign-in is now the entry point**
> (landing → `/about`), **measurements are per garment** (the version history and Compare screen are gone),
> **new job carries three dates**, **projects gained filters**, **birthday/anniversary are month + day**, and the
> fifth tab is **More** (with a bell feed and a support screen). The P9 signature covers everything else; this
> form is signed again once the R2 demo has been walked through (`docs/P9_DEMO_SCRIPT.md`, which now includes
> the R2 route).

---

## 1. What is being reviewed

One phone-first app (430px), one codebase → web/iOS/Android, running on **mock data** with three demo accounts.
All 38 built screens are captured in `docs/P9_REVIEW_PACK.md`; the 2-minute walkthrough is in
`docs/P9_DEMO_SCRIPT.md`.

**In scope:** the 38 screens and every state listed in the review pack, the client brand identity (emblem,
palette, hero photograph), navigation, validation, read-only behaviour, WhatsApp message previews, and the
due engine.

**Out of scope (later phases):** real accounts and data, email verification, payments, file storage, admin
console, data export files, store packaging.

---

## 2. What the build team has verified (automated + browser)

| Check | Result |
|---|---|
| TypeScript (strict) | `npm run typecheck` clean |
| Unit tests (dates, units, phone, auth, customers, measurements, projects, templates, subscription, trash, business, WhatsApp tokens, timezone, due engine, reminder scheduling, seeded demo dataset) | **248 / 248 passing** |
| Production web export | `npm run build:web` → `dist/` |
| Journey test (landing → login → home → customer → due → WhatsApp → settings → subscription → templates → trash → danger zone → paywall → expired read-only) | **14 / 14 steps** (`npm run e2e:web`) |
| Accessibility audit (landing, customers, due, settings, preferences, paywall) | 0 controls under 44px · 0 images without alt/aria-hidden · 0 unlabelled fields · 130% zoom screenshots clean |
| Device-size emulation (375×667, 390×844, 412×915) on the seven busiest screens | 21 / 21 renders with **no horizontal overflow** |
| Contrast on the client palette | ink 16.5:1 · muted 7.3:1 · subtle 5.3:1 · primary 5.5:1 with white / 5.1:1 on paper · warning 5.4:1 · danger 6.2:1 |
| Screen sweep | 38 screens captured at 430×932 @2× (`.tmp-shots/e2e/screens`) |

## 3. What the reviewer must verify on devices

These cannot be proven by the build team (no iOS/Android hardware here):

- [ ] **iPhone SE** — everything fits at 320–375pt, keyboard does not cover a primary action, text at 130%
- [ ] **iPhone 13** — safe areas, sticky footers, sheet behaviour
- [ ] **Pixel 6a** — back gesture, Android keyboard, notification permission prompt
- [ ] **Reminders** — turn on in Preferences, allow notifications, confirm a scheduled reminder fires
- [ ] **WhatsApp** — from Due and from a project, the preview text matches the saved template and opens the
      customer's chat
- [ ] **Feel** — 44px targets reachable one-handed, no janky transitions, nothing clipped

## 4. Known gaps accepted for the MVP (already documented)

| Gap | Where it stands |
|---|---|
| Data export is simulated (records emailed by an Edge Function in P15) | Export screen shows scope/format/ready states |
| Referral credits are **₦0** (feature descoped 14 Nov 2026) | Referral screen states this plainly |
| Plan price is a **₦2,500 placeholder** until D-03 is confirmed | Subscription/Paywall copy |
| Follow-ups mean "completed, awaiting pickup" | Due engine, documented |
| Browsers get the in-app list only (no device notifications) | Due screen states it |
| Hero photograph needs a licence confirmation before public launch | `assets/images/hero-tailoring.jpg` |
| Native builds not booted | Notifications' hardware firing is the reviewer's check above |
| No pricing block on the landing, no email-verification screen | P2 gap / P11 |
| Admin console | P14 |

## 5. Sign-off

Please tick one:

- [ ] **Approved** — design frozen; P10 may begin.
- [ ] **Approved with notes** — notes below; P10 may begin once they are addressed or accepted.
- [ ] **Not approved** — reasons below; no backend work until re-review.

Notes / requested changes:

```
______________________________________________________________________________________

______________________________________________________________________________________
```

**Name:** ______________________________  **Role / business:** ______________________

**Signature:** __________________________  **Date:** ____________

---

*Returned to DIOKS TAILORS. On signature, this document becomes the record of the design freeze for MVP v1.0.*
