/**
 * Domain types — single source of truth for the app.
 * Mirrors the hardened database schema in DIOKS_FashionSuite_Design_and_Dev_Plan.md §9.
 */

export type Unit = 'inches' | 'cm';
export type ProjectStatus = 'pending' | 'in_progress' | 'completed' | 'delivered' | 'archived';
export type FieldGroup = 'upper' | 'lower' | 'length' | 'custom';
export type SubscriptionStatus = 'trialing' | 'active' | 'expired' | 'cancelled';
export type Gender = 'female' | 'male' | 'other';

export interface SocialLinks {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  businessName: string;
  logoUrl?: string;
  phoneNumber?: string;
  whatsappNumber: string;
  email?: string;
  address?: string;
  socialMedia: SocialLinks;
  registrationInfo?: string;
  preferredUnit: Unit;
  referralCode: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  businessId: string;
  fullName: string;
  phoneE164: string;
  whatsappE164?: string;
  email?: string;
  photoUrl?: string;
  gender?: Gender;
  /** `MM-DD` — month and day only. A year is never stored, so age is never implied. */
  birthday?: string;
  /** `MM-DD` — month and day only. */
  anniversary?: string;
  notes?: string;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateField {
  id: string;
  label: string;
  group: FieldGroup;
  type: 'number' | 'text';
  unit?: Unit;
  required?: boolean;
  hint?: string;
  order: number;
}

export interface Template {
  id: string;
  businessId: string;
  name: string;
  isDefault: boolean;
  fields: TemplateField[];
  createdAt: string;
}

/** Which customers a garment category applies to (`unisex` = everyone). */
export type CategoryGender = 'male' | 'female' | 'unisex';

/**
 * One field of a garment category (R2.2). Same shape as `TemplateField`, plus the
 * two things a category needs: a body-diagram anchor and a soft delete.
 * `id` is IMMUTABLE — it is the key inside `CategoryMeasurement.data`, so
 * renaming `label` never re-points a saved number.
 */
export interface CategoryField extends TemplateField {
  /** Body-diagram hotspot id (R2.2f). Defaults to the field id when absent. */
  bodyAnchor?: string;
  /** Soft delete: hides the field from the form, keeps the historical numbers. */
  archivedAt?: string;
}

/**
 * A garment that gets measured (R2.2). `businessId: null` means platform standard:
 * owned by the admin, read-only to tailors (R2 plan §8.3).
 */
export interface Category {
  id: string;
  /** `null` = platform standard (admin-owned, read-only). */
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
  customerId: string;
  businessId: string;
  version: number;
  data: Record<string, number | string | null>;
  unit: Unit;
  isCurrent: boolean;
  notes?: string;
  recordedAt: string;
  /** Set when this version was created by reverting: the version it copied. */
  copiedFromVersion?: number;
  /** The original measurement date carried through a copy (may predate `recordedAt`). */
  sourceRecordedAt?: string;
}

/**
 * One editable measurement per **customer + category** (R2.2 — no versions).
 * Named `CategoryMeasurement` only while the versioned `Measurement` above still
 * exists; R2.2c deletes the version model and this becomes `Measurement`.
 */
export interface CategoryMeasurement {
  id: string;
  businessId: string;
  customerId: string;
  categoryId: string;
  /** Keyed by `CategoryField.id`. */
  data: Record<string, number | string | null>;
  unit: Unit;
  notes?: string;
  updatedAt: string;
}

export type AttachmentKind = 'photo' | 'reference' | 'wa_screenshot' | 'voice';

export interface Attachment {
  id: string;
  kind: AttachmentKind;
  url: string;
  caption?: string;
  width?: number;
  height?: number;
  sort: number;
}

export interface Project {
  id: string;
  customerId: string;
  businessId: string;
  name: string;
  /** The garment this job uses (R2.2) — its measurement is the one printed on the job. */
  categoryId?: string;
  /** @deprecated legacy versioned measurement id — deleted with versioning in R2.2c. */
  measurementId?: string;
  status: ProjectStatus;
  /** When the customer handed the job over. Editable — tailors often log a job late. */
  orderReceivedAt: string;
  /** When the tailor plans to start. Optional: many jobs start the same day. */
  proposedStartAt?: string;
  expectedDeliveryAt: string;
  collectedAt?: string;
  description?: string;
  instructions?: string;
  notes?: string;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  businessId: string;
  status: SubscriptionStatus;
  planName: string;
  trialEndsAt: string;
  currentPeriodEnd?: string;
}

export type ReminderKind = 'delivery' | 'follow_up' | 'birthday' | 'anniversary';

export interface Reminder {
  id: string;
  kind: ReminderKind;
  customerId: string;
  customerName: string;
  projectId?: string;
  projectName?: string;
  dueOn: string;
  daysUntil: number;
  phoneE164: string;
}

export interface AuthSession {
  userId: string;
  email: string;
  fullName: string;
  businessId: string | null;
  hasProfile: boolean;
}

export interface NewBusinessProfile {
  businessName: string;
  /** E.164, e.g. +2348031234567 */
  whatsappNumber: string;
  phoneNumber?: string;
  email?: string;
  logoUrl?: string;
  address?: string;
  socialMedia: SocialLinks;
  registrationInfo?: string;
  preferredUnit: Unit;
  templateKey: 'women' | 'men' | 'children' | 'blank';
  /** Code of the business that invited this one (optional). */
  referrerCode?: string;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  referralCode?: string;
  acceptedTerms: boolean;
}

export interface SignInInput {
  email: string;
  password: string;
}

export type NewCustomer = Omit<Customer, 'id' | 'businessId' | 'createdAt' | 'updatedAt' | 'deletedAt'>;

export type NewProject = Omit<
  Project,
  'id' | 'businessId' | 'attachments' | 'createdAt' | 'updatedAt' | 'status'
> & {
  status?: ProjectStatus;
  attachmentIds?: string[];
};

export interface NewMeasurement {
  customerId: string;
  data: Measurement['data'];
  unit: Unit;
  notes?: string;
  copiedFromVersion?: number;
  sourceRecordedAt?: string;
}

/** Upsert input for the R2.2 measurement — one row per customer + category. */
export interface NewCategoryMeasurement {
  customerId: string;
  categoryId: string;
  data: CategoryMeasurement['data'];
  unit: Unit;
  notes?: string;
}

/** The six messages a tailor sends (screen 35). Bodies are editable per business. */
export type WhatsAppTemplateKey =
  | 'order_received'
  | 'ready_for_pickup'
  | 'delivery_reminder'
  | 'measurement_reminder'
  | 'birthday'
  | 'anniversary';

export interface WhatsAppTemplate {
  id: string;
  businessId: string;
  key: WhatsAppTemplateKey;
  label: string;
  /** Supports `{{customer}} {{project}} {{date}} {{business}}`. */
  body: string;
  updatedAt: string;
}

/**
 * Per-business preferences (screen 34). Units live on `BusinessProfile` and the
 * default template on `Template.isDefault`, so they are not duplicated here.
 */
export interface BusinessSettings {
  businessId: string;
  remindersEnabled: boolean;
  /** Local wall-clock time for due reminders, `HH:MM` (24-hour). */
  reminderTime: string;
  /** Light only in V1; modelled so a dark theme is a data change, not a migration. */
  theme: 'light';
  /** Set by the danger zone: account deletion is scheduled, never instant (P15 purges). */
  deletionRequestedAt?: string;
  updatedAt: string;
}

export type ReferralStatus = 'trial' | 'subscribed';

/** A business that joined with this business's code (screen 37, credits descoped). */
export interface Referral {
  id: string;
  referrerBusinessId: string;
  inviteeBusinessName: string;
  joinedAt: string;
  status: ReferralStatus;
}

