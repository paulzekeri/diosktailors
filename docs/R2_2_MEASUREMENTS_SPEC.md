# R2.2 — Measurements per category: build spec

**Status:** ✅ **all six steps built (5 Dec 2026)** — R2.2a–f shipped, typecheck clean, 258 tests green · awaiting the client's walkthrough and re-signature
**Supersedes** the versioned measurement model from P6 (§2.5 of `CLIENT_FEEDBACK_R2_PLAN.md`)
**Must land before P10 Supabase** — it replaces the measurement table

Answered 5 Dec 2026: the four ★ field ids and **crotch / rise** are approved; **children's garments
are deferred to P14** (until then school uniforms are measured under *Custom / Other*).

**Built, in the order §6 planned:** `data/categories.ts` + repository (a) · profile list, chooser and
upsert entry (b) · versioning deleted, onboarding units-only (c) · `measurement_share` on WhatsApp (d) ·
Settings → Categories (e) · body diagram (f). Verification for each step is in the plan's §7.0b.

---

## 1. Data model

`Template` / `TemplateField` become `Category` / `CategoryField`. The version fields disappear.

```ts
export type CategoryGender = 'male' | 'female' | 'unisex';

export interface CategoryField {
  id: string;              // IMMUTABLE — the key inside Measurement.data
  label: string;           // editable, e.g. "Chest"
  group: FieldGroup;       // 'upper' | 'lower' | 'length' | 'custom'
  type: 'number' | 'text';
  unit?: Unit;
  required?: boolean;
  hint?: string;
  order: number;
  /** Body-diagram hotspot id (R2.2 step 6). */
  bodyAnchor?: string;
  /** Soft delete — hides it from the form, keeps historical numbers. */
  archivedAt?: string;
}

export interface Category {
  id: string;
  /** `null` = platform standard, owned by the admin and read-only to tailors. */
  businessId: string | null;
  name: string;
  gender: CategoryGender;
  fields: CategoryField[];
  order: number;
  archivedAt?: string;
  createdAt: string;
}

export interface Measurement {
  id: string;
  businessId: string;
  customerId: string;
  categoryId: string;
  data: Record<string, number | string | null>;
  unit: Unit;
  notes?: string;
  updatedAt: string;
}
```

**Removed:** `version`, `isCurrent`, `copiedFromVersion`, `sourceRecordedAt`.
**Rule:** one row per `(customerId, categoryId)` — saving again edits it, it never adds a version.

**Gender routing:** the picker shows categories where
`category.gender === 'unisex' || category.gender === customer.gender`.
A customer with no gender on file (or `other`) sees every category.

---

## 2. Repository contract

```ts
categories: {
  list(): Promise<Category[]>;          // standard + this business's own
  save(category: Category): Promise<Category>;  // business-owned only
  archive(id: string): Promise<void>;   // soft delete
},
measurements: {
  listByCustomer(customerId: string): Promise<Measurement[]>;
  get(customerId: string, categoryId: string): Promise<Measurement | null>;
  /** Upsert: one row per customer + category. */
  save(input: {
    customerId: string;
    categoryId: string;
    data: Measurement['data'];
    unit: Unit;
    notes?: string;
  }): Promise<Measurement>;
  remove(customerId: string, categoryId: string): Promise<void>;
}
```

**Deleted:** `listVersions`, `current`, `saveVersion`, `setCurrent`, and the whole
`features/measurements/compare.ts` (+ its screen and tests).

---

## 3. The category catalogue — needs your eye

Built from the list you gave (long-sleeve tee, short-sleeve, polo, trouser, danshiki, suit, shorts).
Every field id below **already exists** in `src/data/templates.ts` except the four marked **★** —
please approve those four new ids and correct any garment or field that is wrong for a Nigerian
tailoring shop.

### Men (`gender: 'male'`)

| Category | Fields |
|---|---|
| **Long-sleeve tee** | neck · shoulder · chest · sleeve length · bicep · wrist · shirt length |
| **Short-sleeve tee** | neck · shoulder · chest · sleeve length · shirt length |
| **Polo** | neck · shoulder · chest · waist · sleeve length · shirt length |
| **Trouser** | waist · hip · thigh · knee · trouser length · inseam · ankle **★** |
| **Danshiki** | neck · shoulder · chest · sleeve length · waist · hip · danshiki length **★** |
| **Suit (two-piece)** | neck · shoulder · chest · waist · hip · sleeve length · bicep · wrist · jacket length · thigh · knee · trouser length · inseam |
| **Shorts** | waist · hip · thigh · inseam · shorts length **★** |

### Women (`gender: 'female'`)

| Category | Fields |
|---|---|
| **Gown / dress** | bust · under bust · waist · hip · shoulder · sleeve length · back length · front length · gown length |
| **Blouse / top** | bust · waist · shoulder · sleeve length · neck · top length |
| **Skirt** | waist · hip · skirt length |
| **Trouser** | waist · hip · thigh · knee · trouser length · inseam · ankle **★** |
| **Kaftan / abaya** | bust · waist · hip · shoulder · sleeve length · kaftan length **★** |
| **Two-piece suit** | bust · waist · hip · shoulder · sleeve length · jacket length · skirt length · trouser length |

### Both (`gender: 'unisex'`)

| Category | Fields |
|---|---|
| **Custom / Other** | empty — the tailor adds the fields they need; this is also where the old demo measurement is filed |

**Answers (5 Dec 2026) — applied in R2.2a:**

1. The four new ids are **approved**: `ankle`, `danshiki_length`, `shorts_length`, `kaftan_length`.
   Everything else reuses an existing id, so historical numbers keep working.
2. **Crotch / rise is in** as `crotch_rise` — on both Trouser categories **and** both suits (the rule the
   build enforces: wherever a category measures `trouser_length`, it measures the rise too).
3. Children's garments are **deferred to P14**; a school uniform is measured under *Custom / Other*.
4. Not added — the catalogue stays exactly as listed, so nothing unapproved reaches the client demo.
   (Agbada / kaftan-for-men / senator / jabba, wrapper / iro & buba / jumpsuit are still worth a P14 pass.)
5. Required stays **the first six fields of each garment**; lower-body extras sit at the end of a suit
   so neck, shoulder, chest, waist, hip and sleeve length stay required.

---

## 4. Screens

| Screen | Change |
|---|---|
| **Customer profile → Measurements** | Version card + history replaced by a **category list**: each applicable garment with *"Taken · 12 fields · 3 Dec"* or *"Not taken"*, tap to open. The **Measure** button opens a chooser sheet. |
| **Measurement entry** (`/customers/[id]/measurements/new?category=<id>`) | Header shows the category + gender. No `category` param → the chooser opens first. Fields grouped as today (`MeasurementInput` reused). Sticky **Save** = upsert. A quiet **Clear this category** (confirm) deletes the row. |
| **Settings → Categories** | New. Two sections: **Standard** (admin, lock icon, read-only) and **Yours** (add / rename / reorder / archive fields, add a category with name + gender). Built on the existing editor at `(app)/templates/[id].tsx`. |
| **New Job (Project) → measurement card** | "*Suit · 12 fields · updated 3 Dec*" instead of *"Version 2 · inches"*. Still optional. |
| **Landing (`/about`)** | Benefit #1 currently sells versioning — rewritten to *"Measure once per garment, keep it forever"*. |
| **Onboarding** | `unit-and-template` becomes **Units only**; `templateKey` leaves `NewBusinessProfile` and `business.create` stops seeding templates. Categories arrive from the platform catalogue, so there is nothing to choose at signup. |

**Deleted:** `customers/[id]/measurements/compare.tsx`, `features/measurements/compare.ts`,
`__tests__/compare.test.ts`, the profile history block, the "New measurement · v3" button,
`provenanceLabel`, and `data/templates.ts` (replaced by `data/categories.ts`).

---

## 5. Migration of existing demo data

`MOCK_VERSION` → **4**. On first hydrate:

```
for each customer with legacy measurement versions:
    take the row with isCurrent = true (else the highest version)
    upsert it into the unisex "Custom / Other" category, mapping data keys 1:1 by field id
```

Nothing is lost and nothing looks empty — Adaeze keeps her 18 numbers, now filed under
*Custom / Other*. Old `templates` rows are dropped from the mock database. A dataset test asserts the
migration maps every legacy key to a real field id.

---

## 6. Build order — six steps, each shippable and testable on its own

| # | Step | Visible? |
|---|---|---|
| **R2.2a** | Data layer: `Category`/`CategoryField`/`Measurement` types, `data/categories.ts` (14 standard categories), `categories` repository + seed. Purely additive. | no — ✅ **built 5 Dec 2026** |
| **R2.2b** | Profile category list + chooser + entry-by-category with upsert save; project card shows the category. | **yes — the big one** · ✅ built |
| **R2.2c** | Remove versioning: compare screen/engine/tests, history, old measurement API, onboarding units-only, landing copy, activate the v4 migration. | yes · ✅ built |
| **R2.2d** | **Share measurements on WhatsApp** (`measurement_share` template + "send to another number"). | yes · ✅ built |
| **R2.2e** | Settings → Categories manager (standard read-only, own editable). | yes · ✅ built |
| **R2.2f** | Body-diagram modal with hotspots driven by `bodyAnchor`. | yes · ✅ built |

Estimate: **7–10 build days** for the six, in that order, one commit each — same rhythm as R2.1.

---

## 7. Test impact

- **Delete:** `measurements/__tests__/compare.test.ts` (~15 assertions).
- **Rewrite:** measurement validation tests; seed dataset test (v4, 14 categories, migration mapping).
- **Add:** gender filtering (male customer sees men's + unisex), upsert keeps one row, archived field
  stays in data but leaves the form, catalogue integrity (unique ids, no duplicate labels).
- **e2e (15 → ~16 steps):** step 04 asserts the category list, step 09 becomes *Categories*, and a new
  step measures a category end-to-end. Screenshot names `16-measurement-entry` / `17-measurement-compare`
  change — the review pack's §5.2 numbering needs a note.
- **P9 sign-off:** the measurement screens are re-opened again (second scope change on that area).

---

## 8. Risks and how I would handle them

| Risk | Handling |
|---|---|
| Losing a customer's numbers in the model change | Migration keeps the current version under Custom/Other + a dataset test that fails if any legacy key has no field |
| Deleting a field that has data | `archivedAt` soft delete only; the values stay in `data`, they just leave the form |
| Category list guessing wrong for the trade | You approve the catalogue in §3 before I code; the tailor can add their own on top |
| Two sources of truth during the switch | Steps b and c are separate commits, so the old API is deleted only once the new screens are live |
| Review pack / sign-off churn | Noted in §7; I will regenerate the screenshots and flag the changed screen numbers |
