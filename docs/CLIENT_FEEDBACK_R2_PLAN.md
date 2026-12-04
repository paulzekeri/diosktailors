# DIOKS · Client feedback round 2 — feasibility review & build plan

**Status:** awaiting your go-ahead · nothing in this document has been built yet
**Baseline:** P9 demo deployed to `https://dioks.lit-grp.com` (251 tests, 14/14 journey steps)
**Reviewed against:** working tree at `5c56d20` + the deployment commits (`9e61de9`, `da03171`)

This is a **scope change to a signed-off design**, so each item below is assessed for
*effort*, *risk* and *what it drags with it* before any code is written.

---

## 1. Verdict at a glance

| # | Request | Verdict | Size | Risk |
|---|---|---|---|---|
| 1 | Birthday = day + month, optional | **Build** | S (½–1 d) | Low — touches the due engine |
| 2 | "New Job (Project)" + received / start / due dates | **Build** | M (1–1½ d) | Low |
| 3 | All project filters incl. overdue | **Build** | S–M (½–1 d) | Low |
| 4 | Customer → project → View details → edit | **Build** | S (¼–½ d) | Low — currently a **real gap** |
| 5 | Measurements per **category**, no versioning | **Build — but first** | **L (5–7 d)** | **High** — data model + core screens |
| 6 | Login as the first screen | **Build** | S (½ d) | Low — needs one product decision |
| 7 | Compact home header + bell + support + chat | **Build (chat = WhatsApp first)** | M (2–3 d) | Medium — real chat needs the backend |
| 8 | Bottom "More" hub: settings, income, community, logout | **Build (income/community = placeholders)** | M (1–1½ d) | Low |
| 9 | Labeled body-diagram modal in measurement entry | **Build with #5** | M (1½–2 d) | Low |
| 10 | Share a customer's measurement to another tailor via WhatsApp | **Build in R2.2** | S (½–1 d) | Low — reuses the P8 WhatsApp sheet |
| 11 | Bulk entry for big orders (e.g. 100 school uniforms) | **V2 — placeholder + design now** | L | High — batch UX, import, duplicate handling |
| 12 | Catalog of work photos under More | **V2 — placeholder now** | L | High — needs image storage (backend) |
| 13 | Plans Basic / Standard / Premium with admin-defined menus | **Model + gate now, admin UI in P14** | M now | Medium — every menu reads from it |

**Totals:** quick wins ≈ **2½–3½ days** · measurement re-architecture ≈ **7–10 days** (now incl. #10) ·
navigation + plan gate ≈ **4–5½ days** → **13–19 build days** in mock data, no backend.
The placeholders for #11–#13 are hours, not days: inert cards plus a plan→feature list.

**The one sequencing rule I would insist on:** item **#5 must be finished *before* P10 (Supabase)**.
It replaces the measurement tables. Building Supabase first means writing the versioned schema,
then migrating it — two migrations for one decision.

---

## 2. Item-by-item

### 1 · Birthday: day + month only, optional — ✅ build, S

**Today:** a full ISO date. `Customer.birthday?: string` (`src/data/types.ts:45`), validated by
`pastDate('Birthday')` (`src/features/customers/validation.ts:27-33,49`), shown as a full date
(`customers/[id].tsx:318`), and fed to `nextOccurrenceISO()` by the due engine
(`src/features/due/engine.ts:110,117`).

**Change:** store month + day (no year), two compact pickers (Month / Day) instead of a calendar —
a native date picker forces a year. The due engine gets a month/day → next-occurrence function.
Anniversary gets the same treatment for consistency (same code path).

**Watch:** **29 February**. A year-less date must still validate (invalid: 31 April), and a 29 Feb
birthday has to resolve in non-leap years — I will resolve it to 28 Feb and say so in the copy.

**Touches:** types, customer validation + form, due engine (+ tests), seed, customer details row.

### 2 · "New Job (Project)" with three dates — ✅ build, M

**Today:** the button reads `New job` (`customers/[id].tsx:169`); the form collects **only** the
delivery date, and `orderReceivedAt` is hard-set to today (`src/features/projects/validation.ts:51`).

**Change:**
- Label → **"New Job (Project)"**
- `Project.orderReceivedAt` becomes editable (defaults to today)
- new optional `Project.proposedStartAt`
- validation: received ≤ proposed start ≤ due (past dates allowed — logging an already-late job is normal)
- all three dates shown on the project detail and in the list row

**Touches:** types, project validation + form, detail screen, seed, 2 test files.

### 3 · All project filters — ✅ build, S–M

**Today:** `ProjectFilter = 'active' | 'completed' | 'delivered' | 'archived' | 'all'`
(`src/data/repository.ts:23`), applied in `mockRepository.ts:695-708`, chips at
`(tabs)/projects.tsx:19-25`.

**Change:** add **Pending**, **In progress** and **Overdue** chips (keep Active/All).
Overdue is *derived*, not a status: due date passed **and** not delivered/archived — the helper
already exists (`isOverdue`, `src/lib/projectStatus.ts:142`). Add a count per chip and let the
chip row scroll horizontally rather than wrap to three lines.

### 4 · Customer → project → view details / edit — ✅ build, S

**This is a real gap, and the client is right.** On the customer profile the Projects list renders
cards with **no press handler at all** (`customers/[id].tsx:300` — `<Card>` with no `onPress`), so
tapping a project does nothing. The detail and edit screens already exist
(`/projects/[id]`, `/projects/[id]/edit`).

**Change:** make each row open the project detail, show a "View details" affordance, and surface an
"Edit" action on the detail screen from that path.

### 5 · Measurements per category, no versioning — ✅ build, **L, highest risk**

**Today (P6):** one versioned measurement history per customer.
`Measurement { version, isCurrent, copiedFromVersion, sourceRecordedAt }` (`types.ts:73-87`),
a `Template` with fields chosen at onboarding (`src/data/templates.ts` — Women / Men / Children /
Blank), the entry screen (`customers/[id]/measurements/new.tsx`, 298 lines), a compare screen and
compare engine (`features/measurements/compare.ts`), and repository methods
`listVersions / current / saveVersion / setCurrent` (`repository.ts:75-80`).

**Target:** a tailor picks a **category** (garment) and gets that garment's fields.
One editable measurement per **customer + category**, no versions.

```
Category    { id, businessId, name, gender: 'male' | 'female' | 'unisex', fields: TemplateField[], order }
Measurement { id, businessId, customerId, categoryId, data, unit, updatedAt }   // one row per pair
```

The category picker filters on `Customer.gender` (decided in §5a): a male customer is offered men's
and unisex garments only, a female customer women's and unisex, and a customer with no gender on file
sees the full list. The list itself is **data**: seeded for the demo, fetched from the repository, and
maintained by the admin once the backend exists.

`Template` / `TemplateField` evolve into this — the field editor already built at
`(app)/templates/[id].tsx` (353 lines) becomes the **category manager**, so the admin work the
client described ("the admin will add those categories and it reflects in the front end") is
mostly re-labelling plus a gender selector.

**Work:**
1. types + repository contract (`listByCustomer`, `get(customer, category)`, `upsert`, `remove`)
2. category seed: long-sleeve tee, short-sleeve tee, polo, trouser, danshiki, suit, shorts,
   plus **Custom / Other** (see decisions) — per gender
3. customer profile: Measurements segment becomes a **category list** (taken / not taken, last updated)
4. entry screen: choose category → its fields (reuse `MeasurementInput`) → save upserts
5. category manager screen + Settings entry
6. **delete** the compare screen, compare engine and its tests; drop the "History" list
7. onboarding step "units & template" → "categories you sew"
8. **marketing copy**: the landing page sells versioning ("Measurements are versioned…",
   `(public)/index.tsx:51`) — must be rewritten
9. seed + ~40 measurement tests rewritten; e2e step 04 and the templates step updated

**Why it is expensive:** it is not one screen — it is the core table, both implementations of the
repository, four screens, the seed, the tests and the marketing copy. **Why it must go first:** the
P10 Postgres schema derives from these types.

### 6 · Login on the first screen — ✅ build, S

**Today:** `(public)/index.tsx` is the marketing landing; `(auth)/login.tsx` is separate; the guard
sends signed-out users to login only when they reach a protected route (`(app)/_layout.tsx:16`).

**Change:** open straight on login when signed out. **Decision needed:** keep the landing page — I
recommend yes, reachable from login ("See what DIOKS does") and used as the public/referral link,
rather than throwing away a screen the client approved in P9.

### 7 · Compact home header + bell + support — ✅ build, M

**Today:** a large display greeting + `Avatar size="lg"` with a presence dot (`(tabs)/home.tsx:160-173`).

**Change:**
- name and avatar shrink; bell + help icons at the top
- **bell** → notification list. Real push cannot exist before the backend (already deferred as
  DEF-03), so it shows the in-app due/reminder feed the P8 engine already produces
- **help/support icon** → new `/support` screen: FAQ, **"Chat on WhatsApp"** (`wa.me` deep link,
  works today), and a message form

**The honest limit:** "in-app chat" needs a backend, realtime and moderation. Until P10 the options
are (a) WhatsApp-first, (b) a form saved locally and emailed. I recommend (a) now, real chat when
the Supabase work lands.

### 8 · Bottom bar → "More" hub — ✅ build, M (placeholders)

**Today:** five tabs — Home · Customers · Projects · Due · Settings (`(tabs)/_layout.tsx`).

**Change:** the fifth tab becomes **More** (a menu icon already exists in
`components/ui/icons.tsx`), opening a hub: **Settings** (the existing hub), **Income tracker**,
**Community**, **Support**, **Log out**.

**Income tracker** and **Community** ship as **placeholders** ("coming soon") in this round. They
are real products, not screens: a ledger with categories and reports; a social network with
profiles, address-based matching, moderation and notifications. Both belong in the V1.1 register
with a spec before a build estimate means anything.

### 9 · Labeled body diagram — ✅ build with #5, M

**Today:** nothing; only small mannequin/ruler icons (`components/ui/icons.tsx`).

**Change:** a modal (the `Sheet` component already exists) showing a front/back figure with labeled
points; tapping a label jumps to that field; only labels for the **selected category's** fields are
drawn, so a trouser category highlights the lower body only.

**Asset decision:** I recommend a **vector figure drawn in SVG** — brand-consistent, crisp at every
size, no licence cost, and the labels can be data-driven. A commissioned illustration is prettier
but adds an external dependency and waiting time.

### 10 · Share a customer's measurements via WhatsApp — ✅ build in R2.2, S

**This is the cheapest high-value item in the whole list**, because P8 already built the machinery:
`features/whatsapp/WhatsAppSheet.tsx`, the token renderer (`send.ts`), and six editable messages
stored per business (`data/whatsappTemplates.ts`).

**Change:** a **"Share measurements"** action on the customer profile and on each category card that
opens the existing preview sheet with a new message kind:

```
measurement_share  →  "Ada Okafor — Suit (male), inches
                       Chest 40 · Waist 34 · Sleeve 24.5 · Trouser length 41 …
                       Measured 3 Dec · DIOKS FashionSuite"
```

Tokens needed: `{{category}} {{gender}} {{fields}} {{date}} {{business}}`. The tailor picks the
category (or "all categories") and the phone number to send to — a colleague's number, not
necessarily a saved customer, so the sheet needs a "send to another number" field.

**Why it matters:** the client's real workflow is a tailor who is stuck on 100 school uniforms and
asks a colleague for help. WhatsApp text is enough for that today; no backend, no permissions, no
cost. It also gives the client something concrete while the bigger items are being built.

### 11 · Bulk entry for a 100-piece order — 🕐 V2, placeholder now

The client's example is a school with 100 pupils: 100 customer records, 100 sets of measurements.

**Why not now:** it is a workflow, not a field. It needs batch customer capture (paste a class list /
CSV import), a "next measurement" loop that keeps the category and unit, duplicate-name handling,
and a progress indicator. Doing it half-way (e.g. only "copy measurements from another customer")
would create data the tailor then has to clean up.

**Placeholder now:** a **More → Bulk entry** row marked "coming soon", so it appears in the plan and
the client can see the intent. **Cheap interim win inside R2.2:** "Duplicate this customer's
measurements to another customer" for the same category — one tap, covers the common
"same uniform, next pupil" case without the batch machinery.

### 12 · Catalog of work photos under More — 🕐 V2, placeholder now

Tailors upload pictures of finished jobs (marketing/portfolio).

**Why not now:** images are the one thing that cannot be faked locally. Real use needs storage,
per-business ownership, quota, moderation and public/private visibility — all P10+ (and a paid tier
feature, see #13). The current photo picker stores local URIs, which do not survive a device change.

**Placeholder now:** a **More → Catalog** row ("coming soon") and a `catalog` feature key so the tier
engine already knows about it.

### 13 · Plans: Basic / Standard / Premium, menus defined by admin — 🟡 model now, admin UI in P14

The client wants the subscription tier to decide what a business can see and do, with the mapping
maintained in the admin backend.

**What exists today:** `Subscription { status, planName, trialEndsAt, currentPeriodEnd }`
(`types.ts:119-125`) and read-only gating for an expired plan (`useReadOnly`,
`PaywallNotice`). There is **no** per-feature entitlement and no admin UI (`(admin)` routes are P14).

**What I propose now (small, avoids a rewrite later):**

```
FeatureKey = 'income_tracker' | 'catalog' | 'community' | 'bulk_entry' | 'measurement_share'
           | 'export' | 'templates' | 'whatsapp_messages' | 'reminders'

Plan       { key: 'basic' | 'standard' | 'premium', name, price, features: FeatureKey[] }
Entitlement{ businessId, plan, features: FeatureKey[] }   // admin can override per business
```

- a mock `PLAN_FEATURES` map ships in the build (all three plans = everything, so nothing looks broken)
- `useFeature(key)` hook + `<FeatureGate>` component; menus and buttons read from it
- an **upgrade** affordance instead of a hidden item: a locked row with "Available on Standard"
  converts better than a vanished one, and tells the client the tier exists
- the admin screen that edits `PLAN_FEATURES` per business is **P14**, and until then the map is a
  constant — no visual difference to the client except the badges

**Decision needed:** which features belong to which tier. Until the client answers, all three plans
get everything so nothing is hidden in the demo.

---

## 3. Recommended order — three releases

### R2.1 · Quick wins (≈ 2½–3½ days) — ship to the client first
`#4` project links → `#1` birthday → `#2` job dates → `#3` filters → `#6` login-first

All five are small, independent and visible on the demo link within a day of starting. They fix the
two things the client actually stumbled on (dead project rows, missing filters) and cost little.

### R2.2 · Measurement re-architecture (≈ 7–10 days) — before Supabase
`#5` categories (gender-aware) + `#9` diagram + **`#10` share via WhatsApp** + landing/onboarding copy

This is the structural change. It rewrites the core table, so it must land before P10 or you pay for
it twice. It delivers the flow the client described — *customer is male → offer men's garments →
measure* — plus the one thing that makes the app immediately useful to a working tailor: sending a
measurement to a colleague on WhatsApp.

### R2.3 · Navigation, support & the plan gate (≈ 4–5½ days)
`#7` compact home + bell + support → `#8` More hub → `#13` feature keys + `useFeature` gate →
**placeholders for `#11` bulk entry, `#12` catalog, and chat (V3)**

Do this **after** R2.2 so Support and More are built around the final measurement flow, and so the
More hub is designed once — with every future item already sitting in its list.

### Then → P10 Supabase (unchanged scope, new schema)
The category-based model makes P10 simpler: one `measurements` row per (customer, category) with a
unique constraint, no version table, no `is_current` flag to keep in sync.

---

## 4. What I recommend **not** building yet

| Item | Why | What I'd ship instead |
|---|---|---|
| **Community** (tailors by address) | Needs profiles, geo/address matching, moderation, reporting, realtime, notifications, privacy policy and abuse handling. It is a separate product with its own spec. | A **More → Community** placeholder card that says "coming soon", plus a short V1.1 spec |
| **Income tracker** | A ledger with categories, expenses, reporting and export. Half-built money features erode trust. | Placeholder row; build it after P10 when data persists server-side |
| **Real in-app chat** (V3) | Needs the backend, message history, unread state, safety/moderation | **WhatsApp-first support** now; placeholder conversation screen so the data model can be planned |
| **Bulk entry for 100-piece orders** (V2) | Batch capture + import + progress + duplicate handling is a workflow, not a field | **More → Bulk entry** placeholder + "duplicate measurements to another customer" in R2.2 |
| **Catalog of work photos** (V2) | Needs server-side image storage, quota, visibility and moderation; local URIs do not survive a device change | **More → Catalog** placeholder + the `catalog` feature key |
| **Admin UI for plan → feature mapping** (P14) | It is an admin surface, and the admin product does not exist yet | Commit the `PLAN_FEATURES` model and the `useFeature` gate now; the editor comes with P14 |
| **Push notifications** | Already deferred as DEF-03 (requires server + APNs/FCM) | The bell shows the in-app feed the P8 engine already computes |

---

## 5. Decisions

### 5a. Answered in this review — recorded 12 December 2026

| Question | Answer | What it means in code |
|---|---|---|
| **Category list** | The listed set is approved **for the preview/test**; once the backend is wired the **admin** maintains the real list for men and women, and the form fetches it | Categories must be **data-driven from day one** — seeded for the demo, read through the repository. Swapping the seed for a DB table becomes a data change, not a rewrite |
| **Categories × gender** | The app already knows the gender from the customer record, so it should offer the applicable garments itself | `Category.gender` becomes an **applicability tag** (`male` / `female` / `unisex`); the picker filters on `Customer.gender`; a customer with no gender (or `other`) sees everything |
| **Landing page** | Keep it as **About DIOKS**, reachable from login | Login becomes the entry screen; the landing is linked from it and stays the public/referral URL |
| **Support / chat** | WhatsApp-first is fine; real chat lands in **V3**, but the placeholder ships now so the data can be planned | `/support` ships with WhatsApp + FAQ; a disabled **Chat** row appears in More as the planning hook |

### 5b. Still open — needed before R2.2 / R2.3

1. **Birthday** — confirm no year is stored at all (so age is never shown or implied). *Recommend: yes.*
2. **Birthday with a month but no day** — allow it (remind on the 1st) or require both? *Recommend: require both.*
3. **Anniversary** — same month + day treatment as birthday?
4. **Date received** — required and prefilled with today, or optional?
5. **Existing demo measurement** — auto-file it under **Custom/Other** so the demo does not look empty? *Recommend: yes.*
6. **Diagram asset** — vector figure we draw (fast, recommended), or a commissioned illustration?
7. **Bell** — is the in-app reminders feed enough for now, with push after the backend?
8. **Bulk-entry stop-gap** — is *"duplicate this customer's measurements to another customer"* worth shipping in R2.2 as the interim answer to the 100-piece order?
9. **Share measurements** — allow "send to another number", or only saved customers? *Recommend any number: a colleague is not a customer.*
10. **Plan → feature matrix** — which features sit in Basic vs Standard vs Premium? Until answered, all three plans get everything so nothing is hidden in the demo.
11. **Paid placement** — are Catalog / Community / Income tracker **premium**, or a separate add-on?

---

## 6. Impact on existing work

| Area | Impact |
|---|---|
| Tests (251) | #1 rewrites the birthday cases in the due-engine tests; #5 deletes `compare.test.ts` and rewrites ~40 measurement assertions; #2/#3 add validation + filter cases |
| e2e journey (14 steps) | step 04 (customer profile) and 09 (templates) need updating for categories; add one category-measurement step |
| P9 sign-off | this is a **signed-off screen set**: #1, #2, #3, #5, #6, #7, #8 all change screens already reviewed. Needs the client's written approval (these notes) and a re-open of the affected gates |
| Plan doc | add these items to §7.0a (scope lock) and the session log §7.0b |
| V1.1 register | add **Community**, **Income tracker**, **In-app chat (V3)**, **Catalog (V2)**, **Bulk entry (V2)** and **plan entitlements + admin mapping (P14)** as DEF items with the reasons above |
| Deployment | every R2.x release goes to `dioks.lit-grp.com` the same way (see `DEPLOY_CLIENT_TEST.md`) |

---

## 7. What I would start on the moment you say go

**R2.1, in this order** (each one is a separate commit that can be demoed):

1. Make the customer-profile project rows tappable → project detail → edit *(15 min, fixes a dead end)*
2. Project filters: Pending · In progress · Overdue + counts *(half a day)*
3. New Job (Project) with received / proposed start / due *(a day)*
4. Birthday + anniversary as month + day, optional *(half a day)*
5. Login-first with the landing kept as an About page *(half a day)*

Then I'd stop, put it on the demo link for the client to confirm, and start R2.2 (categories) on your
approval of the answers in §5b.

**R2.1 needs none of the open answers** — every item in it is already agreed, so it can start today.
R2.2 waits on §5b items 1–6; R2.3 waits on items 7–11 (the plan matrix is the only one that can hold
up a *screen*, and I can build the gate with "everything unlocked" until it is answered).

Each release goes to `dioks.lit-grp.com` the same way as R1 — and once the FTP upload is confirmed
working, I would switch the GitHub Action on so every push deploys itself (see
`DEPLOY_CLIENT_TEST.md` §2d).
