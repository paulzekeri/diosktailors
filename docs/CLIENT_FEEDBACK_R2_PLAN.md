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

### 5 · Measurements per category, no versioning but should be editable— ✅ build, **L, highest risk**

**Today (P6):** one versioned measurement history per customer.
`Measurement { version, isCurrent, copiedFromVersion, sourceRecordedAt }` (`types.ts:73-87`),
a `Template` with fields chosen at onboarding (`src/data/templates.ts` — Women / Men / Children /
Blank), the entry screen (`customers/[id]/measurements/new.tsx`, 298 lines), a compare screen and
compare engine (`features/measurements/compare.ts`), and repository methods
`listVersions / current / saveVersion / setCurrent` (`repository.ts:75-80`).

**Target:** a tailor picks a **category** (garment) and gets that garment's fields.
One editable measurement per **customer + category**, no versions but allow for edit.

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
| **Old demo measurement** | Auto-file it under **Custom / Other** so the demo does not look empty | The mock migration moves the existing single measurement into a `custom` category — no data disappears |
| **Diagram** | A **vector figure we draw** (no commissioned asset) | Front + back SVG in the brand palette; hotspot ids come from each field's `body_anchor`, so a custom field can still point at a body part (or fall back to the list) |
| **Birthday** | **Month + day only, no year**; if any is given, both are required | `birthday` / `anniversary` become `'MM-DD'`; the due engine gets a year-less occurrence helper. 29 Feb reminds on 28 Feb in non-leap years |
| **Share measurements** | Send to **any number**, not only saved customers | The WhatsApp preview sheet gets a "send to another number" field — a colleague is not a customer record |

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
| e2e journey (15 steps) | step 04 (customer profile) and 09 (templates) need updating for categories; add one category-measurement step |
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

---

## 8. Backend design note — where custom measurement fields live

This answers the question raised after the review: *"if a tailor adds a field unique to him, will it be
JSON, can Supabase handle it, and how does he stay the only one who sees it?"*

### 8.1 The short answer

| Thing | Storage | Why |
|---|---|---|
| **Field definitions** (which fields a category has, labels, order, unit, required) | **Real relational rows** | They need to be queried, ordered, renamed, archived and permission-checked |
| **Field values** (40in chest, 34in waist…) | **One `jsonb` column per measurement** | The shape differs per category and per tailor; a JSON map is the only shape that does not need a migration every time somebody adds a field |
| **Tenant isolation** | `business_id` on every row + **Row Level Security** | Standard enforced by the database, not the app |

So: **not "everything JSON"** — only the values. Definitions stay relational, which is what keeps
renaming, ordering and the admin/tailor split sane.

**Can Supabase handle JSONB?** Yes — Supabase *is* Postgres. JSONB is a native type: indexable (GIN),
queryable (`data->>'chest'`, `data @> '{"chest": 40}'`, `data ? 'chest'`), returned as a normal object
by `supabase-js`, and validated with `check (jsonb_typeof(data) = 'object')`. There is no size or
feature limitation here. (One gotcha: `->>` returns text, so numeric range filters need
`(data->>'chest')::numeric`.)

### 8.2 Schema sketch (P10)

```sql
-- Categories: a garment. business_id NULL = platform standard, owned by the admin.
create table categories (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid references businesses(id),           -- NULL → standard, admin-owned
  name        text not null,
  gender      text not null default 'unisex' check (gender in ('male','female','unisex')),
  archived_at timestamptz,
  created_at  timestamptz not null default now()
);

-- Field definitions. key is the JSON key and is IMMUTABLE; label is the editable part.
create table category_fields (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id) on delete cascade,
  business_id uuid references businesses(id),           -- NULL → standard field
  key         text not null,                            -- e.g. 'chest', 'custom_collar_stand'
  label       text not null,                            -- editable: 'Chest'
  field_group text not null default 'upper',
  value_type  text not null default 'number' check (value_type in ('number','text')),
  unit        text check (unit in ('inches','cm')),
  required    boolean not null default false,
  body_anchor text,                                     -- drives the diagram modal (#9)
  sort_order  int not null default 0,
  archived_at timestamptz,
  unique (category_id, key)
);

-- One measurement row per customer + category. No versions.
create table measurements (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id),
  customer_id uuid not null references customers(id) on delete cascade,
  category_id uuid not null references categories(id),
  data        jsonb not null default '{}'::jsonb,       -- { "chest": 40, "waist": 34.5 }
  unit        text not null default 'inches' check (unit in ('inches','cm')),
  notes       text,
  updated_at  timestamptz not null default now(),
  unique (business_id, customer_id, category_id),        -- the "one editable measurement" rule
  check (jsonb_typeof(data) = 'object')
);

create index measurements_data_gin on measurements using gin (data);  -- only if we add value search
```

### 8.3 How a tailor's own field stays private

Every row carries `business_id`, and `business_id IS NULL` means "platform standard". RLS does the rest:

```sql
alter table categories      enable row level security;
alter table category_fields enable row level security;
alter table measurements    enable row level security;

-- read: platform standard OR my own
create policy categories_read on categories for select
  using (business_id is null or business_id = current_business_id());

-- write: only my own rows (the admin writes the NULL rows with the service role in P14)
create policy categories_write on categories for all
  using (business_id = current_business_id())
  with check (business_id = current_business_id());

-- same two policies on category_fields; measurements is business_id-only both ways
create policy measurements_all on measurements for all
  using (business_id = current_business_id())
  with check (business_id = current_business_id());
```

`current_business_id()` is a small SQL function (or a JWT claim set by Supabase's custom access-token
hook) that resolves `auth.uid()` → the tailor's business. Because the read policy is
`business_id is null OR business_id = mine`:

- **the admin's standard fields appear for everyone** (read-only to tailors),
- **a tailor's own field appears only to that tailor** — two tailors can both invent "collar stand"
  without colliding, because each row belongs to a different `business_id`,
- a tailor cannot see, edit or delete another tailor's field even by calling the API directly, since
  the database filters it before the app ever sees it.

### 8.4 Three rules that matter more than the schema

1. **`key` is immutable; `label` is editable.** The value map is keyed by `key`, so renaming "Chest" to
   "Chest (full)" is safe, but changing the key would orphan history. (`data/templates.ts` already
   documents this rule for template field ids — the DB inherits it.)
2. **Never hard-delete a field that has data.** Set `archived_at`; hide it from the form, keep the
   values. A `DELETE` would silently strip numbers out of a customer's measurement.
3. **Validate the shape on write** — zod in the app, plus a trigger that rejects keys not present in
   `category_fields`, so a buggy client cannot write `{ "chest ": 40 }` and quietly split the data.

### 8.5 Why not a column per field, or EAV rows?

| Option | Verdict |
|---|---|
| **A column per measurement field** | Impossible — every tailor's new field would be an `ALTER TABLE` on a live database |
| **EAV (`measurement_values` rows)** | Correct but heavy: 18–40 rows per measurement (100 school uniforms ≈ 4,000 rows), every read needs a pivot, writes stop being atomic |
| **JSONB values + relational definitions** | ✅ one row per measurement, atomic upsert, no migration when a field is added, definitions still queryable |

### 8.6 What the tailor actually experiences

- **Adds a field** under Settings → Categories → their category: it shows up for them on the next
  screen load. No migration, no deploy, no effect on any other business.
- **The admin adds a standard field** (or renames one): every tailor sees it next time the form loads —
  again no migration, because the form is data.
- **Nothing breaks in history**: values are keyed by the immutable `key`, so relabelling never
  re-points a saved number.

### 8.7 Why this makes P10 a swap, not a rewrite

The mock already stores exactly this shape — `Measurement.data: Record<string, number | string | null>`
(`src/data/types.ts:78`) with fields defined in `Template.fields`. So R2.2's `Category` /
`CategoryField` types map 1:1 onto the two tables above, and the repository methods
(`listByCustomer`, `get`, `upsert`) become three PostgREST calls. The only genuinely new work in P10 is
the RLS function and the write-validation trigger.
