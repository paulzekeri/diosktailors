import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import {
  ArchiveIcon,
  CommunityIcon,
  CreditCardIcon,
  DownloadIcon,
  EditIcon,
  GiftIcon,
  HelpIcon,
  InfoIcon,
  LogOutIcon,
  MessageCircleIcon,
  ScissorsIcon,
  SettingsIcon,
  SparklesIcon,
  TemplatesIcon,
  TrashIcon,
  UserPlusIcon,
  WalletIcon,
} from '@/components/ui/icons';
import { repo } from '@/data';
import { systemKeys } from '@/data/queryKeys';
import { useAuth } from '@/features/auth/AuthProvider';
import { useStyleCatalog } from '@/features/catalog/queries';
import { useCommunities, useCommunityInvites } from '@/features/community/queries';
import { useDeletedCustomers } from '@/features/customers/queries';
import { useFinanceEntries } from '@/features/finance/queries';
import { currentMonthKey, summarizeMonthFinance } from '@/features/finance/summary';
import {
  COMING_SOON,
  PLAN_NAMES,
  STAFF_ROLE_META,
  featureAllowed,
  planSupportsStaff,
  staffRoleCanAccessFeature,
  staffRoleCanAccessSettingsArea,
  type FeatureKey,
} from '@/features/plans/entitlements';
import { useBusiness } from '@/features/settings/queries';
import { subscriptionRowValue } from '@/features/subscription/copy';
import { usePlanKey, useSubscription } from '@/features/subscription/queries';
import { useWhatsAppTemplates } from '@/features/whatsapp/queries';
import { formatNaira } from '@/lib/date';
import { formatPhoneDisplay } from '@/lib/phone';
import { subscriptionStatusLabel } from '@/lib/subscription';
import { colors, fontFamily, fontWeights, layout, radius, spacing } from '@/theme';

const ROADMAP_COPY: Partial<Record<FeatureKey, { title: string; detail: string }>> = {
  catalog: {
    title: 'Style catalog',
    detail: 'Save photos of finished outfits to show customers during consultations (Pro rollout).',
  },
  bulk_entry: {
    title: 'Bulk measurement entry',
    detail: 'Enter bridal party, choir, or school uniform measurements in one sheet.',
  },
};

function studioInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'DK'
  );
}

/** Low-poly geometric hero banner in DIOKS forest emerald & tailoring gold. */
function StudioPolyBanner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 430 220"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <linearGradient id="dioksMoreOverlay" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0E2012" stopOpacity="0.22" />
          <stop offset="65%" stopColor="#0E2012" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0B190E" stopOpacity="0.48" />
        </linearGradient>
      </defs>

      {/* Base */}
      <rect width="430" height="220" fill="#16301B" />

      {/* Left forest & emerald facets */}
      <polygon points="0,0 118,0 72,96 0,74" fill="#134B26" />
      <polygon points="0,74 72,96 44,172 0,154" fill="#196635" />
      <polygon points="0,154 44,172 0,220" fill="#123F22" />
      <polygon points="44,172 72,96 146,162 112,220 0,220" fill="#1D754A" />
      <polygon points="118,0 208,0 158,84 72,96" fill="#0F6C2B" />
      <polygon points="72,96 158,84 146,162" fill="#0C7A1B" />

      {/* Center transitional emerald-teal & olive facets */}
      <polygon points="208,0 286,0 242,92 158,84" fill="#1B6A44" />
      <polygon points="158,84 242,92 214,174 146,162" fill="#2A7248" />
      <polygon points="146,162 214,174 176,220 112,220" fill="#185432" />
      <polygon points="214,174 282,156 266,220 176,220" fill="#466939" />

      {/* Right warm bronze & tailoring gold facets */}
      <polygon points="286,0 374,0 326,88 242,92" fill="#6F5B28" />
      <polygon points="242,92 326,88 282,156 214,174" fill="#8A692C" />
      <polygon points="374,0 430,0 430,78 326,88" fill="#9E7634" />
      <polygon points="326,88 430,78 430,158 358,154" fill="#B58942" />
      <polygon points="326,88 358,154 282,156" fill="#C8A15A" />
      <polygon points="282,156 358,154 342,220 266,220" fill="#8C6529" />
      <polygon points="358,154 430,158 430,220 342,220" fill="#744E20" />

      {/* Subtle architectural facet highlights */}
      <polygon points="158,84 242,92 208,0" fill="#FFFFFF" fillOpacity="0.05" />
      <polygon points="326,88 358,154 430,78" fill="#FFFFFF" fillOpacity="0.07" />
      <polygon points="72,96 146,162 44,172" fill="#000000" fillOpacity="0.06" />

      {/* Contrast veil for crisp white identity typography */}
      <rect width="430" height="220" fill="url(#dioksMoreOverlay)" />
    </svg>
  );
}

export function MorePage() {
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const planKey = usePlanKey();
  const systemConfig = useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });
  const staffRole = session?.staffRole;
  const canSeeFinance = featureAllowed('income_tracker', planKey, staffRole, systemConfig.data);
  const canManageSubscription = staffRoleCanAccessSettingsArea('subscription', staffRole);
  const canManageStaff = staffRoleCanAccessSettingsArea('staff', staffRole);
  const canEditBusiness = staffRoleCanAccessSettingsArea('business', staffRole);

  const business = useBusiness();
  const subscription = useSubscription();
  const whatsapp = useWhatsAppTemplates();
  const deleted = useDeletedCustomers();
  const finance = useFinanceEntries();
  const catalogEnabled = Boolean(systemConfig.data?.styleCatalogEnabled);
  const catalog = useStyleCatalog();
  const communities = useCommunities();
  const communityInvites = useCommunityInvites();

  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const studioName = business.data?.businessName ?? 'Your studio';
  const phoneDisplay = business.data ? formatPhoneDisplay(business.data.whatsappNumber) : undefined;
  const planTierLabel = `${PLAN_NAMES[planKey]} Plan`;
  const planStatusText = subscription.data ? subscriptionStatusLabel(subscription.data) : undefined;
  const planValue = subscription.data ? subscriptionRowValue(subscription.data) : undefined;
  const roleLabel =
    staffRole && staffRole !== 'owner' ? `${STAFF_ROLE_META[staffRole].badge} seat` : undefined;
  const deletedCount = deleted.data?.length ?? 0;
  const catalogCount = catalog.data?.length;
  const plannedFeatures: ReadonlyArray<FeatureKey> = catalogEnabled
    ? COMING_SOON
    : (['catalog', ...COMING_SOON] as const);
  const monthSummary = finance.data ? summarizeMonthFinance(finance.data, currentMonthKey()) : null;
  const netValue =
    canSeeFinance && monthSummary && monthSummary.entryCount > 0
      ? `${monthSummary.netProfit >= 0 ? '+' : '-'}${formatNaira(Math.abs(monthSummary.netProfit))}`
      : !canSeeFinance
        ? 'Standard'
        : undefined;
  const myBizId = business.data?.id ?? '';
  const joinedCommunitiesCount =
    communities.data?.filter((c) => c.members.some((m) => m.businessId === myBizId)).length ?? 0;
  const pendingInvitesCount =
    communityInvites.data?.filter((i) => i.invitedBusinessId === myBizId && i.status === 'pending').length ?? 0;
  const communityValue =
    pendingInvitesCount > 0
      ? `${pendingInvitesCount} invite`
      : joinedCommunitiesCount > 0
        ? `${joinedCommunitiesCount} joined`
        : undefined;

  const studioRows: SettingsRow[] = [
    ...(catalogEnabled
      ? [
          {
            key: 'catalog',
            label: 'Style catalog',
            hint: 'Finished outfits to show during consultations',
            value: catalogCount !== undefined ? `${catalogCount} styles` : undefined,
            icon: <TemplatesIcon size={22} color={colors.primaryDeep} />,
            onPress: () => navigate('/catalog'),
          },
        ]
      : []),
    ...(staffRoleCanAccessFeature('income_tracker', staffRole)
      ? [
          {
            key: 'income',
            label: 'Daily cash book',
            hint: 'Daily cashbook, job balances & monthly profit',
            value: netValue,
            icon: <WalletIcon size={22} color={colors.primary} />,
            onPress: () => navigate('/income'),
          },
        ]
      : []),
    {
      key: 'community',
      label: 'Tailor community',
      hint: 'Local groups, cooperatives & loan updates',
      value: communityValue,
      icon: <CommunityIcon size={22} color={colors.primaryDeep} />,
      onPress: () => navigate('/community'),
    },
    ...(canManageStaff
      ? [
          {
            key: 'staff',
            label: 'Staff & team',
            hint: 'Add tailors, supervisors or secretaries',
            value: planSupportsStaff(planKey) ? 'Team' : 'Premium',
            icon: <UserPlusIcon size={22} color={colors.primaryDeep} />,
            onPress: () => navigate('/settings/staff'),
          },
        ]
      : []),
    {
      key: 'settings',
      label: 'Studio settings',
      hint: 'Profile, measurement units, reminders',
      icon: <SettingsIcon size={22} color={colors.primary} />,
      onPress: () => navigate('/settings'),
    },
    {
      key: 'categories',
      label: 'Garments & fields',
      hint: 'What you measure, and the fields in each',
      icon: <ScissorsIcon size={22} color={colors.success} />,
      onPress: () => navigate('/settings/categories'),
    },
    {
      key: 'whatsapp-templates',
      label: 'WhatsApp messages',
      hint: 'Templates for pickups and celebrations',
      value: whatsapp.data ? `${whatsapp.data.length}` : undefined,
      icon: <MessageCircleIcon size={22} color={colors.whatsappDeep} />,
      onPress: () => navigate('/settings/whatsapp-templates'),
    },
    ...(canManageSubscription
      ? [
          {
            key: 'subscription',
            label: 'Subscription & billing',
            hint: 'Plan status, renewal, and trial',
            value: planValue,
            icon: <CreditCardIcon size={22} color={colors.warning} />,
            onPress: () => navigate('/settings/subscription'),
          },
        ]
      : []),
    {
      key: 'archived',
      label: 'Archived jobs',
      hint: 'Browse and reopen past completed work',
      icon: <ArchiveIcon size={22} color={colors.info} />,
      onPress: () => navigate('/archived'),
    },
    {
      key: 'trash',
      label: 'Recently deleted',
      hint: 'Restore deleted customers within 30 days',
      value: deletedCount > 0 ? `${deletedCount}` : undefined,
      icon: <TrashIcon size={22} color={colors.inkMuted} />,
      onPress: () => navigate('/trash'),
    },
    {
      key: 'export',
      label: 'Export my data',
      hint: 'Download customer & measurement backup',
      icon: <DownloadIcon size={22} color={colors.success} />,
      onPress: () => navigate('/settings/export'),
    },
    {
      key: 'referral',
      label: 'Refer & earn',
      hint: 'Share your studio invite code',
      value: business.data?.referralCode,
      icon: <GiftIcon size={22} color={colors.primary} />,
      onPress: () => navigate('/settings/referral'),
    },
  ];

  const supportRows: SettingsRow[] = [
    {
      key: 'support',
      label: 'Help & Support',
      hint: 'Quick answers and WhatsApp help',
      icon: <HelpIcon size={22} color={colors.info} />,
      onPress: () => navigate('/support'),
    },
    {
      key: 'roadmap',
      label: 'Coming next to DIOKS',
      hint: catalogEnabled ? 'Bulk measurement entry for groups & teams' : 'Style catalog & bulk measurement entry',
      value: `${plannedFeatures.length} planned`,
      icon: <SparklesIcon size={22} color={colors.warning} />,
      onPress: () => setRoadmapOpen(true),
    },
    {
      key: 'about',
      label: 'About DIOKS',
      hint: 'How your digital measurement book works',
      icon: <InfoIcon size={22} color={colors.primaryDeep} />,
      onPress: () => navigate('/about'),
    },
    {
      key: 'signout',
      label: 'Sign out',
      destructive: true,
      icon: <LogOutIcon size={22} color={colors.danger} />,
      onPress: () => setConfirmSignOut(true),
    },
  ];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  }

  return (
    <Screen padded={false} ambience="none" contentStyle={{ paddingTop: 0, gap: spacing.md }} bottomPadding={spacing.xxl}>
      {/* Full-bleed geometric studio header */}
      <div
        style={{
          position: 'relative',
          minHeight: 208,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)',
          paddingBottom: spacing.xl,
          paddingLeft: layout.gutter,
          paddingRight: layout.gutter,
        }}
      >
        <StudioPolyBanner />

        {/* Top bar: visible plan tier + studio edit */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
          }}
        >
          {canManageSubscription ? (
            <button
              type="button"
              aria-label={`Current plan: ${planTierLabel}${planStatusText ? `, ${planStatusText}` : ''}. Manage subscription`}
              onClick={() => navigate('/settings/subscription')}
              style={{
                minHeight: layout.touchTarget,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                borderRadius: radius.md,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                border: '1px solid rgba(255, 255, 255, 0.34)',
                backdropFilter: 'blur(8px)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: spacing.xs,
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  fontFamily: fontFamily.bold,
                  fontWeight: fontWeights.bold,
                  fontSize: 13,
                  lineHeight: '16px',
                  color: colors.white,
                  whiteSpace: 'nowrap',
                }}
              >
                {planTierLabel}
              </span>
              {planStatusText ? (
                <span
                  style={{
                    fontFamily: fontFamily.medium,
                    fontWeight: fontWeights.medium,
                    fontSize: 12,
                    lineHeight: '16px',
                    color: 'rgba(255, 255, 255, 0.86)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  · {planStatusText}
                </span>
              ) : null}
            </button>
          ) : (
            <div
              aria-label={`Current plan: ${planTierLabel}${roleLabel ? `, ${roleLabel}` : ''}`}
              style={{
                minHeight: 36,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                borderRadius: radius.md,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: spacing.xs,
              }}
            >
              <span
                style={{
                  fontFamily: fontFamily.bold,
                  fontWeight: fontWeights.bold,
                  fontSize: 13,
                  lineHeight: '16px',
                  color: colors.white,
                  whiteSpace: 'nowrap',
                }}
              >
                {planTierLabel}
              </span>
              {roleLabel ? (
                <span
                  style={{
                    fontFamily: fontFamily.medium,
                    fontWeight: fontWeights.medium,
                    fontSize: 12,
                    lineHeight: '16px',
                    color: 'rgba(255, 255, 255, 0.86)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  · {roleLabel}
                </span>
              ) : null}
            </div>
          )}

          {canEditBusiness ? (
            <button
              type="button"
              aria-label="Edit business profile"
              onClick={() => navigate('/settings/business')}
              style={{
                minHeight: layout.touchTarget,
                paddingLeft: spacing.sm,
                paddingRight: spacing.xs,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'none',
                border: 'none',
                color: colors.white,
                cursor: 'pointer',
              }}
            >
              <EditIcon size={15} color={colors.white} />
              <span
                style={{
                  fontFamily: fontFamily.semiBold,
                  fontWeight: fontWeights.semiBold,
                  fontSize: 13,
                  lineHeight: '16px',
                  color: colors.white,
                }}
              >
                Edit studio
              </span>
            </button>
          ) : null}
        </div>

        {/* Centered studio avatar & identity */}
        <button
          type="button"
          aria-label={canEditBusiness ? `Open business profile for ${studioName}` : studioName}
          onClick={() => {
            if (canEditBusiness) navigate('/settings/business');
          }}
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: spacing.sm,
            background: 'none',
            border: 'none',
            padding: spacing.xs,
            cursor: canEditBusiness ? 'pointer' : 'default',
            alignSelf: 'center',
            maxWidth: '100%',
          }}
        >
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: radius.full,
              border: `3px solid ${colors.white}`,
              backgroundColor: colors.primary,
              boxShadow: '0 8px 22px rgba(0, 0, 0, 0.24)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {business.data?.logoUrl ? (
              <img
                src={business.data.logoUrl}
                alt={studioName}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <span
                style={{
                  fontFamily: fontFamily.bold,
                  fontWeight: fontWeights.bold,
                  fontSize: 26,
                  lineHeight: '30px',
                  letterSpacing: -0.4,
                  color: colors.white,
                }}
              >
                {studioInitials(studioName)}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, maxWidth: '100%' }}>
            <AppText
              variant="h3"
              weight="bold"
              color={colors.white}
              center
              numberOfLines={1}
              style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.28)' }}
            >
              {studioName}
            </AppText>
            <AppText
              variant="caption"
              color="rgba(255, 255, 255, 0.9)"
              center
              tabular
              numberOfLines={1}
              style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.25)' }}
            >
              {[planValue ?? planTierLabel, phoneDisplay, roleLabel].filter(Boolean).join(' · ') || 'Manage your studio & settings'}
            </AppText>
          </div>
        </button>
      </div>

      {/* Full-width icon-led list menu */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
        <SettingsSection variant="flush" rows={studioRows} />
        <SettingsSection variant="flush" rows={supportRows} />
      </div>

      {/* Upcoming roadmap bottom sheet */}
      <Sheet
        visible={roadmapOpen}
        onClose={() => setRoadmapOpen(false)}
        title="Coming next to DIOKS"
        subtitle={`${plannedFeatures.length} upcoming tools — nothing here is half-built or locked behind fake buttons.`}
        footer={<Button label="Got it" variant="secondary" onPress={() => setRoadmapOpen(false)} />}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          {plannedFeatures.map((key) => {
            const item = ROADMAP_COPY[key as keyof typeof ROADMAP_COPY];
            if (!item) return null;
            return (
              <div
                key={key}
                style={{
                  padding: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  border: `1px solid ${colors.hairline}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: spacing.xxs,
                }}
              >
                <AppText variant="label">{item.title}</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {item.detail}
                </AppText>
              </div>
            );
          })}
        </div>
      </Sheet>

      <ConfirmDialog
        visible={confirmSignOut}
        title="Sign out of DIOKS?"
        message="Your customers, measurements, and jobs stay saved on this device. You can sign back in anytime."
        confirmLabel="Sign out"
        destructive
        loading={signingOut}
        onConfirm={() => void handleSignOut()}
        onCancel={() => setConfirmSignOut(false)}
      />
    </Screen>
  );
}
