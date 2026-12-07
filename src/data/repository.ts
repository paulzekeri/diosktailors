import type {
  AuthSession,
  BusinessProfile,
  BusinessSettings,
  Category,
  CategoryMeasurement,
  Community,
  CommunityInvite,
  CommunityMessage,
  CommunityNoticeTag,
  Customer,
  DiscoverableTailor,
  FinanceEntry,
  NewBusinessProfile,
  NewCategoryMeasurement,
  NewCommunityInput,
  NewCustomer,
  NewFinanceEntry,
  NewProject,
  Project,
  ProjectStatus,
  Referral,
  Reminder,
  SignInInput,
  SignUpInput,
  Subscription,
  WhatsAppTemplate,
} from './types';


export type ProjectFilter =
  | 'active'
  | 'scheduled'
  | 'pending'
  | 'in_progress'
  | 'overdue'
  | 'completed'
  | 'delivered'
  | 'archived'
  | 'all';

/**
 * The contract every data source satisfies.
 * Screens never import Supabase: screen → hook → repository → mock | supabase.
 */
export interface Repository {
  auth: {
    getSession(): Promise<AuthSession | null>;
    signIn(input: SignInInput): Promise<AuthSession>;
    signUp(input: SignUpInput): Promise<AuthSession>;
    signOut(): Promise<void>;
    requestPasswordReset(email: string): Promise<void>;
    resetPassword(token: string, password: string): Promise<void>;
  };
  business: {
    get(): Promise<BusinessProfile>;
    /** Onboarding only. Mirrors the `create_business_profile` RPC in Phase 10. */
    create(input: NewBusinessProfile): Promise<BusinessProfile>;
    save(patch: Partial<BusinessProfile>): Promise<BusinessProfile>;
  };
  /** Preferences (screen 34). Mirrors the `business_settings` table in Phase 10. */
  settings: {
    get(): Promise<BusinessSettings>;
    save(patch: Partial<BusinessSettings>): Promise<BusinessSettings>;
  };
  /** The six editable WhatsApp messages (screen 35); rendered by the P8 engine. */
  whatsapp: {
    list(): Promise<WhatsAppTemplate[]>;
    save(template: WhatsAppTemplate): Promise<WhatsAppTemplate>;
  };
  /** Businesses that joined with this referral code (screen 37; credits descoped). */
  referrals: {
    list(): Promise<Referral[]>;
  };
  /** Danger zone (screen 39). Deletion is scheduled, never instant. */
  account: {
    requestDeletion(): Promise<{ scheduledFor: string }>;
    cancelDeletion(): Promise<void>;
  };
  customers: {
    list(query?: string): Promise<Customer[]>;
    get(id: string): Promise<Customer>;
    create(input: NewCustomer): Promise<Customer>;
    update(id: string, patch: Partial<Customer>): Promise<Customer>;
    softDelete(id: string): Promise<void>;
    restore(id: string): Promise<void>;
    listDeleted(): Promise<Customer[]>;
    /** "Delete now" in the trash: removes the customer and their records. */
    purge(id: string): Promise<void>;
  };

  /**
   * The garment catalogue (R2.2). Standard rows (`businessId: null`) are the admin's:
   * every business reads them, none may change them — `read_only` is thrown instead,
   * mirroring the RLS policy that makes a standard row unwritable in P10.
   * `list()` returns archived rows too; screens decide whether to show them.
   */
  categories: {
    list(): Promise<Category[]>;
    /** Business-owned only. A standard category is refused with `read_only`. */
    save(category: Category): Promise<Category>;
    /** Soft delete: the garment leaves the picker, its saved numbers stay put. */
    archive(id: string): Promise<void>;
  };

  measurements: {
    /**
     * R2.2 — measurements are per garment, one editable row each.
     * `save` is an upsert: saving the same garment twice edits the row.
     */
    listByCustomer(customerId: string): Promise<CategoryMeasurement[]>;
    get(customerId: string, categoryId: string): Promise<CategoryMeasurement | null>;
    save(input: NewCategoryMeasurement): Promise<CategoryMeasurement>;
    /** Drops the garment's numbers for this customer; the category itself stays. */
    remove(customerId: string, categoryId: string): Promise<void>;
  };
  projects: {
    list(filter?: ProjectFilter): Promise<Project[]>;
    byCustomer(customerId: string): Promise<Project[]>;
    get(id: string): Promise<Project>;
    create(input: NewProject): Promise<Project>;
    update(id: string, patch: Partial<Project>): Promise<Project>;
    setStatus(id: string, status: ProjectStatus): Promise<Project>;
  };
  reminders: {
    due(windowDays?: number): Promise<Reminder[]>;
  };
  subscription: {
    get(): Promise<Subscription>;
    /**
     * Mock renewal (screen 36/41). Phase 13 replaces this with Paystack:
     * `startCheckout()` → hosted page → signature-verified webhook.
     */
    renew(): Promise<Subscription>;
    startCheckout(): Promise<{ url: string }>;
  };
  finance: {
    list(): Promise<FinanceEntry[]>;
    create(input: NewFinanceEntry): Promise<FinanceEntry>;
    update(id: string, patch: Partial<FinanceEntry>): Promise<FinanceEntry>;
    remove(id: string): Promise<void>;
    recordProjectPayment(input: {
      projectId: string;
      amount: number;
      entryDate: string;
      amountCharged?: number;
      notes?: string;
      payments?: Array<{ amount: number; entryDate: string; notes?: string }>;
      markDelivered?: boolean;
    }): Promise<{ project: Project; entry?: FinanceEntry }>;
  };
  community: {
    list(): Promise<Community[]>;
    get(id: string): Promise<Community>;
    messages(communityId: string): Promise<CommunityMessage[]>;
    create(input: NewCommunityInput): Promise<Community>;
    join(communityId: string): Promise<Community>;
    joinByCode(code: string): Promise<Community>;
    leave(communityId: string): Promise<void>;
    sendMessage(communityId: string, body: string): Promise<CommunityMessage>;
    pinNotice(
      communityId: string,
      input: { title: string; body: string; tag?: CommunityNoticeTag },
    ): Promise<Community>;
    directory(query?: string): Promise<DiscoverableTailor[]>;
    invites(): Promise<CommunityInvite[]>;
    sendInvite(communityId: string, targetBusinessId: string): Promise<CommunityInvite>;
  };
}

export class RepositoryError extends Error {
  constructor(
    public code:
      | 'invalid_credentials'
      | 'email_taken'
      | 'profile_exists'
      | 'not_found'
      | 'not_authenticated'
      | 'subscription_expired'
      | 'read_only'
      | 'invalid_transition'
      | 'network'
      | 'unknown',
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'RepositoryError';
  }
}

/** User-facing copy for repository failures (never show raw errors). */
export const repositoryErrorCopy: Record<RepositoryError['code'], string> = {
  invalid_credentials: 'That email and password do not match. Please try again.',
  email_taken: 'An account with this email already exists. Try signing in instead.',
  profile_exists: 'This account already has a business profile.',
  not_found: 'We could not find that record. It may have been deleted.',
  not_authenticated: 'Please sign in again to continue.',
  subscription_expired: 'Your subscription has ended. Renew to make changes — your records are safe.',
  read_only: 'That garment belongs to the standard DIOKS catalogue and cannot be changed.',
  invalid_transition: 'That status change is not allowed. Pull to refresh and try again.',
  network: 'No connection. Your changes are saved and will sync when you are back online.',
  unknown: 'Something went wrong. Please try again.',
};

export function toRepositoryError(error: unknown): RepositoryError {
  if (error instanceof RepositoryError) return error;
  return new RepositoryError('unknown', error instanceof Error ? error.message : undefined);
}
