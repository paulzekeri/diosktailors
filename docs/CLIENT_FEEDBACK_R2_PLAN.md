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
| 9 | Labeled body-diagram modal in measurement entry | **Build with #5** | M (1½–2 d) | Low — asset decision |

**Totals:** quick wins ≈ **2½–3½ days** · measurement re-architecture ≈ **6½–9 days** ·
navigation/support ≈ **3–4½ days** → **12–17 build days** in mock data, no backend.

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
Category    { id, businessId, name, gender?, fields: TemplateField[], order }
Measurement { id, businessId, customerId, categoryId, data, unit, updatedAt }   // one row per pair
```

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

---

## 3. Recommended order — three releases

### R2.1 · Quick wins (≈ 2½–3½ days) — ship to the client first
`#4` project links → `#1` birthday → `#2` job dates → `#3` filters → `#6` login-first

All five are small, independent and visible on the demo link within a day of starting. They fix the
two things the client actually stumbled on (dead project rows, missing filters) and cost little.

### R2.2 · Measurement re-architecture (≈ 6½–9 days) — before Supabase
`#5` categories + `#9` diagram + landing/onboarding copy

This is the structural change. It rewrites the core table, so it must land before P10 or you pay for
it twice. It also gives the client the screen they described ("pick men → pick a garment → measure").

### R2.3 · Navigation & support (≈ 3–4½ days)
`#7` compact home + bell + support → `#8` More hub with placeholders and Log out

Do this **after** R2.2 so the Support and More screens are built around the final measurement flow
rather than being re-touched.

### Then → P10 Supabase (unchanged scope, new schema)
The category-based model makes P10 simpler: one `measurements` row per (customer, category) with a
unique constraint, no version table, no `is_current` flag to keep in sync.

---

## 4. What I recommend **not** building yet

| Item | Why | What I'd ship instead |
|---|---|---|
| **Community** (tailors by address) | Needs profiles, geo/address matching, moderation, reporting, realtime, notifications, privacy policy and abuse handling. It is a separate product with its own spec. | A **More → Community** placeholder card that says "coming soon", plus a short V1.1 spec |
| **Income tracker** | A ledger with categories, expenses, reporting and export. Half-built money features erode trust. | Placeholder row; build it after P10 when data persists server-side |
| **Real in-app chat** | Needs the backend, message history, unread state, safety/moderation | **WhatsApp-first support** (works today) + optional message form |
| **Push notifications** | Already deferred as DEF-03 (requires server + APNs/FCM) | The bell shows the in-app feed the P8 engine already computes |

---

## 5. Decisions I need before starting

1. **Birthday** — confirm no year is stored at all (so no age is ever shown or implied).
2. **Birthday with only a month** — allow "month only" (remind on the 1st) or require both month + day?
   *My recommendation: require both when the customer supplies one.*
3. **Anniversary** — same day + month treatment?
4. **Date received** — required with today's date prefilled, or optional?
5. **Category list** — approve the starting set: long-sleeve tee, short-sleeve tee, polo, trouser,
   danshiki, suit, shorts, **Custom/Other**? Anything missing (agbada, kaftan, skirt, blouse, gown…)?
6. **Categories and gender** — one list for everyone, or separate men / women / children lists
   (same garment can need different fields)?
7. **Existing measurements** — when the new build ships, should the demo's old single measurement be
   auto-filed under **Custom/Other** so nothing looks empty?
8. **Diagram** — approve a vector figure we draw (fast), or do you want a commissioned illustration
   (slower, needs an asset from the client)?
9. **Landing page** — keep it as an "About DIOKS" page reachable from login (recommended), or remove it?
10. **Bell** — is an in-app reminders feed enough for now, with real push later?
11. **Support** — accept WhatsApp-first, with in-app chat after the backend?
12. **More hub** — confirm 4 tabs + More (Home · Customers · Projects · Due · More).

---

## 6. Impact on existing work

| Area | Impact |
|---|---|
| Tests (251) | #1 rewrites the birthday cases in the due-engine tests; #5 deletes `compare.test.ts` and rewrites ~40 measurement assertions; #2/#3 add validation + filter cases |
| e2e journey (14 steps) | step 04 (customer profile) and 09 (templates) need updating for categories; add one category-measurement step |
| P9 sign-off | this is a **signed-off screen set**: #1, #2, #3, #5, #6, #7, #8 all change screens already reviewed. Needs the client's written approval (these notes) and a re-open of the affected gates |
| Plan doc | add these items to §7.0a (scope lock) and the session log §7.0b |
| V1.1 register | add **Community**, **Income tracker**, **In-app chat** as new DEF items with the reasons above |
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
approval of the answers in §5.
