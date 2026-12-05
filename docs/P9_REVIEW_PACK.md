# P9 · Review pack — every screen, with evidence

Screenshots were captured from the **exported web build** at 430×932 (2× DPI) by
`npm run e2e:web -- --screens` → `.tmp-shots/e2e/screens`. They are a build artifact (git-ignored); re-run the
command to regenerate. The journey test (`npm run e2e:web`) proves the main path end-to-end.

Plan §5.2 numbers are given so a reviewer can compare against the specification.

> **R2 round — this pack needs re-capturing (5 Dec 2026).** The R2 feedback changed these routes and added
> screens, so `-- --screens` must be re-run before the next review: `/` is now **`/login`** (landing moved to
> `/about`), `/customers/cus_1/measurements/new?category=…` is the entry form, the **compare** shot is retired,
> `/templates` is now **`/settings/categories`** (plus a category editor), and there are three new captures —
> **`/more`**, **`/notifications`** and **`/support`**. Everything else in this pack still describes the build.

## A. Public and auth

| Shot | Screen | Route | §5.2 | Notes |
|---|---|---|---|---|
| `01-landing` | Landing | `/` | 1 | Client emblem, blended hero photo, both CTAs, trust row, measurement card, feature card |
| `02-login` | Log in | `/login` | 4 | Demo accounts, show/hide password, inline errors |
| `03-register` | Register | `/register` | 5 | Consent + optional referral code, strength meter |
| `04-forgot` | Forgot password | `/forgot-password` | 6 | Sent state copy |
| `05-reset` | Reset password | `/reset-password` | 7 | Token handling is stubbed until P11 |

Not built deliberately: **Pricing** (§5.2 #2) and **Legal** (§5.2 #3) — P2 gaps; **Verify email** (#8) is P11.

## B. Onboarding (fresh account `new@dioks.app`)

| Shot | Screen | Route | §5.2 | Notes |
|---|---|---|---|---|
| `06-onboarding-welcome` | Welcome | `/welcome` | 9 | Value carousel, skip |
| `07-onboarding-business` | Business profile | `/business` | 10 | Shared form (same as Settings), logo picker, extra details |
| `08-onboarding-units` | Units & template | `/unit-and-template` | 11 | in/cm, starter templates, field preview |
| `09-onboarding-referral` | Referral | `/referral` | 12 | Validate/skip |
| `10-onboarding-done` | Done / tour | `/done` | 13 | Creates the profile, seeds the template, starts the trial |

## C. The book (demo studio)

| Shot | Screen | Route | §5.2 | Notes |
|---|---|---|---|---|
| `11-home` | Home dashboard | `/home` | 14 | Trial 9 days, Today card (overdue / today / next 7), stats, quick actions, Next up, celebrations, recent customers · **shows the forest-dusk backdrop preview** (session 18); other screens remain light |
| `12-customers` | Customers | `/customers` | 15 | Search, A–Z sections, active-job counts, recently-deleted link |
| `13-new-customer` | New customer | `/customers/new` | 19 | Duplicate-phone guard, E.164 preview, "measure next" |
| `14-customer-profile` | Customer profile | `/customers/cus_1` | 20 | Current version grid, history, compare link, Projects/Details tabs |
| `15-customer-edit` | Edit customer | `/customers/cus_1/edit` | 21 | Prefilled, delete (soft) with confirmation |
| `16-measurement-entry` | Measurement entry | `/customers/cus_1/measurements/new` | 23 | 18 fields, fraction chips, ghosts, drafts, sticky save |
| `17-measurement-compare` | Compare versions | `…/measurements/compare` | 24 | Changed-only filter, unit-aware deltas, revert |
| `18-new-project` | New project | `/customers/cus_1/projects/new` | 25 | Linked measurement version, date picker, photos |
| `19-projects` | Projects | `/projects` | 16 | Five filters, overdue highlighting |
| `20-project-detail` | Project detail | `/projects/prj_1` | 26 | Status machine, WhatsApp preview, measurements, attachments |
| `21-project-edit` | Edit project | `/projects/prj_1/edit` | 27 | Customer fixed |
| `22-attachments` | Attachments | `/projects/prj_1/attachments` | 29 | Add/caption/remove, 12-photo cap |
| `23-archived` | Archived | `/archived` | 30 | Grouped by year, reopen |
| `24-templates` | Templates | `/templates` | 31 | Default badge, field counts |
| `25-template-editor` | Template editor | `/templates/tpl_women` | 32 | Rename keeps the id, custom fields, reorder, delete |
| `26-due` | Due | `/due` | 17 | Overdue / this week, pickups, WhatsApp, reminder state |

## D. Settings and plan

| Shot | Screen | Route | §5.2 | Notes |
|---|---|---|---|---|
| `27-settings` | Settings hub | `/settings` | 18 | Studio / plan / data sections, read-only banner when expired |
| `28-settings-business` | Business profile | `/settings/business` | 33 | Same form as onboarding |
| `29-settings-preferences` | Preferences | `/settings/preferences` | 34 | Units, default template, reminders switch + time, theme disabled |
| `30-settings-whatsapp` | WhatsApp messages | `/settings/whatsapp-templates` | 35 | Six templates, tokens, live preview, restore default |
| `31-settings-subscription` | Subscription | `/settings/subscription` | 36 | Status, dates, inclusions, renewal, account |
| `32-settings-referral` | Referral | `/settings/referral` | 37 | Code, WhatsApp invite, joined list, ₦0 credit note |
| `33-settings-export` | Export data | `/settings/export` | 38 | Scope, format, email target, preparing → ready (simulated) |
| `34-settings-danger` | Danger zone | `/settings/danger` | 39 | Sign out everywhere, purge, typed confirmation, scheduled deletion |
| `35-trash` | Recently deleted | `/trash` | 40 | 30-day countdown, restore, delete now |
| `36-paywall` | Paywall | `/paywall` | 41 | Active and expired states, renewal, read-only reassurance |
| `37-expired-settings` | Settings (expired) | `/settings` | 18 | Read-only banner, `Expired · read-only` plan row |
| `38-expired-blocked` | New customer (expired) | `/customers/new` | 19 | Paywall notice replaces the form — no way around it |

## E. Not in this pack

| Screen | Why |
|---|---|
| §5.2 #2 Pricing, #3 Legal | Not built (P2 scope gap, listed in §7.1) |
| #8 Verify email | P11, needs real email confirmation |
| #22 Measurements history as its own route | History renders inside the customer profile (`14-customer-profile`); the standalone route is deferred |
| #28 Status transition sheet | Rendered on the project detail screen; exercised in the P5 browser log (§7.0b session 9) |
| #42–44 Admin | P14 |

## F. How this pack was produced

```bash
npm run typecheck
npm test
EXPO_PUBLIC_SHOW_DEV=1 npm run build:web    # keep the design-system gallery for the demo
npm run e2e:web                             # 14-step journey, fails loudly
npm run e2e:web -- --a11y                   # adds the accessibility report + 130% zoom shots
npm run e2e:web -- --screens                # captures the 38 shots above
npm run e2e:web -- --devices                # three phone viewports + overflow check
```

`EXPO_PUBLIC_SHOW_DEV=1` is what keeps the "View the design system" CTA and `/dev/gallery` available in the
demo build. A plain `npm run build:web` hides both and redirects `/dev/gallery` to the landing — verified in
the P9 browser pass.

## G. Device-size emulation (web)

Before the physical-device pass, the seven busiest screens were rendered at the three review sizes and checked
for horizontal overflow:

| Device | Viewport | Screens | Overflow |
|---|---|---|---|
| iPhone SE | 375×667 | landing · home · due · customer · measurement entry · settings · paywall | **0 / 7** |
| iPhone 13 | 390×844 | same seven | **0 / 7** |
| Pixel 6a | 412×915 | same seven | **0 / 7** |

Artifacts: `.tmp-shots/e2e/devices/<device>-<screen>.png` (21 shots) and the 130% zoom pair in
`.tmp-shots/e2e/a11y-*-130.png`.

**Observed, for the reviewer to judge on hardware:** on iPhone SE the measurement entry's sticky footer (primary
save + "Save draft") occupies roughly a quarter of the viewport, so only ~two measurement fields are visible at
once. It is deliberate — the save action is always reachable one-handed — but if it feels heavy on a real SE it
is a small, isolated fix (compact the draft link into the same row).
