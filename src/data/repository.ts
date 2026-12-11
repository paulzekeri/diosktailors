import type {
  AdminConfig,
  AdminRole,
  AdminUser,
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
  MarketerProfile,
  NewAdminUser,
  NewBusinessProfile,
  NewCategoryMeasurement,
  NewCommunityInput,
  NewCustomer,
  NewFinanceEntry,
  NewPayoutRequest,
  NewProject,
  NewStaffMember,
  NewStyleCatalogItem,
  PayoutRequest,
  PayoutStatus,
  PlanKey,
  Project,
  ProjectStatus,
  PromoSlide,
  Referral,
  Reminder,
  SignInInput,
  SignUpInput,
  StaffMember,
  StaffRole,
  StyleCatalogItem,
  Subscription,
  SubscriptionStatus,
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
  /** Businesses that joined with this referral code, and studio cash withdrawal requests. */
  referrals: {
    list(): Promise<Referral[]>;
    listPayouts(): Promise<PayoutRequest[]>;
    requestPayout(input: NewPayoutRequest): Promise<PayoutRequest>;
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
     * Annual renewal across Basic (₦3,000), Standard (₦5,000), and Premium (₦10,000),
     * payable via Paystack or redeemed using DOIK POINT.
     */
    renew(options?: { useDoikCoins?: boolean; planKey?: PlanKey }): Promise<Subscription>;
    startCheckout(): Promise<{ url: string }>;
    /**
     * Top up DOIK POINT balance (1 DOIK POINT = ₦1) via Paystack instant top-up or manual bank transfer.
     */
    topUpPoints(amount: number): Promise<{ doikCoins: number; added: number }>;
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
  system: {
    getConfig(): Promise<AdminConfig>;
    listPromos(): Promise<PromoSlide[]>;
    listSupportContacts(): Promise<AdminUser[]>;
  };
  catalog: {
    list(): Promise<StyleCatalogItem[]>;
    create(input: NewStyleCatalogItem): Promise<StyleCatalogItem>;
    update(id: string, patch: Partial<StyleCatalogItem>): Promise<StyleCatalogItem>;
    remove(id: string): Promise<void>;
  };
  marketer: {
    getProfile(): Promise<MarketerProfile>;
    updateProfile(patch: Partial<MarketerProfile>): Promise<MarketerProfile>;
    listReferrals(): Promise<Referral[]>;
    listPayouts(): Promise<PayoutRequest[]>;
    requestPayout(input: NewPayoutRequest): Promise<PayoutRequest>;
  };
  staff: {
    list(): Promise<StaffMember[]>;
    create(input: NewStaffMember): Promise<StaffMember>;
    updateRole(staffId: string, role: StaffRole): Promise<StaffMember>;
    toggleActive(staffId: string, active: boolean): Promise<StaffMember>;
    remove(staffId: string): Promise<void>;
  };
  admin: {
    listTailors(): Promise<Array<BusinessProfile & { subscription?: Subscription; referralCount?: number; referredByCode?: string }>>;
    resetTailorPassword(userId: string, newPassword: string): Promise<void>;
    updateTailorCoins(businessId: string, coins: number): Promise<BusinessProfile>;
    updateTailorSubscription(
      businessId: string,
      input: { status?: SubscriptionStatus; addDays?: number; planKey?: PlanKey },
    ): Promise<Subscription>;
    listMarketers(): Promise<Array<MarketerProfile & { referralCount: number; subscribedCount: number; pendingPayoutNgn: number }>>;
    updateMarketerPoints(marketerId: string, points: number): Promise<MarketerProfile>;
    listPayouts(): Promise<PayoutRequest[]>;
    processPayout(
      payoutId: string,
      input: { status: PayoutStatus; viaPaystack?: boolean; note?: string },
    ): Promise<PayoutRequest>;
    saveGlobalCategory(category: Category): Promise<Category>;
    deleteGlobalCategory(categoryId: string): Promise<void>;
    getConfig(): Promise<AdminConfig>;
    saveConfig(patch: Partial<AdminConfig>): Promise<AdminConfig>;
    listPromos(): Promise<PromoSlide[]>;
    savePromo(slide: PromoSlide): Promise<PromoSlide>;
    deletePromo(id: string): Promise<void>;
    listDefaultWhatsAppTemplates(): Promise<Array<Pick<WhatsAppTemplate, 'key' | 'label' | 'body'>>>;
    saveDefaultWhatsAppTemplate(key: WhatsAppTemplate['key'], body: string): Promise<void>;
    listAdminUsers(): Promise<AdminUser[]>;
    createAdminUser(input: NewAdminUser): Promise<AdminUser>;
    updateAdminUser(adminUserId: string, patch: Partial<AdminUser>): Promise<AdminUser>;
    updateAdminUserRole(adminUserId: string, role: AdminRole): Promise<AdminUser>;
    toggleAdminUserActive(adminUserId: string, active: boolean): Promise<AdminUser>;
    removeAdminUser(adminUserId: string): Promise<void>;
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
