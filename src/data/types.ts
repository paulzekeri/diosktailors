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
  /** Opt-in: lets other tailors find this studio in the Tailor Directory for community invites. */
  discoverableInDirectory?: boolean;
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

/** Which customers a garment category applies to (`unisex` = everyone). */
export type CategoryGender = 'male' | 'female' | 'unisex';

/**
 * One field of a garment category (R2.2). `id` is IMMUTABLE — it is the key inside
 * `CategoryMeasurement.data`, so renaming `label` never re-points a saved number.
 */
export interface CategoryField {
  id: string;
  label: string;
  group: FieldGroup;
  type: 'number' | 'text';
  unit?: Unit;
  required?: boolean;
  hint?: string;
  order: number;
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

/**
 * One editable measurement per **customer + garment** (R2.2 — no versions).
 * The unique key is `(businessId, customerId, categoryId)`; saving again edits it.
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
  /** Agreed tailoring fee in Naira. Part payments and balances live in `FinanceEntry`. */
  amountCharged?: number;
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

export type ReminderKind = 'start' | 'delivery' | 'follow_up' | 'birthday' | 'anniversary';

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
  /** Code of the business that invited this one (optional). */
  referrerCode?: string;
  discoverableInDirectory?: boolean;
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

export interface InitialJobPayment {
  amount: number;
  entryDate?: string;
  notes?: string;
}

export type NewProject = Omit<
  Project,
  'id' | 'businessId' | 'attachments' | 'createdAt' | 'updatedAt' | 'status'
> & {
  status?: ProjectStatus;
  attachmentIds?: string[];
  /** Optional part payment / deposit received when opening the job. */
  depositPaid?: number;
  /** Optional list of one or more part payments recorded when creating the job. */
  initialPayments?: InitialJobPayment[];
};

/** Upsert input for the R2.2 measurement — one row per customer + category. */
export interface NewCategoryMeasurement {
  customerId: string;
  categoryId: string;
  data: CategoryMeasurement['data'];
  unit: Unit;
  notes?: string;
}

/** The seven messages a tailor sends (screen 35). Bodies are editable per business. */
export type WhatsAppTemplateKey =
  | 'order_received'
  | 'ready_for_pickup'
  | 'delivery_reminder'
  | 'measurement_reminder'
  | 'measurement_share'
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

export type FinanceEntryType = 'income' | 'expense';

export type FinanceIncomeSource = 'job_payment' | 'item_sale' | 'other_income';
export type FinanceExpenseSource = 'general' | 'materials' | 'outside_work' | 'operations';
export type FinanceSource = FinanceIncomeSource | FinanceExpenseSource;

/** One daily income or expense transaction in the tailor's cashbook. */
export interface FinanceEntry {
  id: string;
  businessId: string;
  type: FinanceEntryType;
  source: FinanceSource;
  title: string;
  amount: number;
  /** `YYYY-MM-DD` local calendar date. */
  entryDate: string;
  projectId?: string;
  customerId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type NewFinanceEntry = Omit<FinanceEntry, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>;

export type CommunityPurpose = 'general' | 'cooperative' | 'official';
export type CommunityJoinMode = 'open' | 'invite_only';
export type CommunityRole = 'admin' | 'member';
export type CommunityNoticeTag = 'loan' | 'grant' | 'meeting' | 'update';

export interface CommunityMember {
  businessId: string;
  studioName: string;
  area?: string;
  phone?: string;
  instagram?: string;
  role: CommunityRole;
  joinedAt: string;
}

export interface CommunityNotice {
  id: string;
  communityId: string;
  title: string;
  body: string;
  tag: CommunityNoticeTag;
  authorName: string;
  createdAt: string;
}

export interface CommunityMessage {
  id: string;
  communityId: string;
  senderBusinessId: string;
  senderStudioName: string;
  senderRole: CommunityRole;
  body: string;
  createdAt: string;
}

export interface Community {
  id: string;
  name: string;
  area: string;
  purpose: CommunityPurpose;
  joinMode: CommunityJoinMode;
  description: string;
  inviteCode: string;
  createdByBusinessId: string | null;
  members: CommunityMember[];
  pinnedNotice?: CommunityNotice;
  lastMessagePreview?: string;
  lastMessageAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewCommunityInput {
  name: string;
  area: string;
  purpose: Exclude<CommunityPurpose, 'official'>;
  joinMode: CommunityJoinMode;
  description: string;
}

export interface DiscoverableTailor {
  businessId: string;
  studioName: string;
  area: string;
  whatsappNumber?: string;
  instagram?: string;
  specialty?: string;
}

export interface CommunityInvite {
  id: string;
  communityId: string;
  communityName: string;
  invitedBusinessId: string;
  invitedStudioName: string;
  invitedByBusinessId: string;
  invitedByStudioName: string;
  status: 'pending' | 'accepted';
  createdAt: string;
}
