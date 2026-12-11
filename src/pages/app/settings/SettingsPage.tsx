import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  AlertTriangleIcon,
  ChevronRightIcon,
  CreditCardIcon,
  DownloadIcon,
  GiftIcon,
  MessageCircleIcon,
  MoonIcon,
  ScissorsIcon,
  SlidersIcon,
  StoreIcon,
  SunIcon,
  TrashIcon,
  UserPlusIcon,
} from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError, type ThemeMode } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDeletedCustomers } from '@/features/customers/queries';
import { planSupportsStaff, staffRoleCanAccessSettingsArea } from '@/features/plans/entitlements';
import { useBusiness, useBusinessSettings, useSaveBusinessSettings } from '@/features/settings/queries';
import { subscriptionRowValue } from '@/features/subscription/copy';
import { usePlanKey, useReadOnly, useSubscription } from '@/features/subscription/queries';
import { useWhatsAppTemplates } from '@/features/whatsapp/queries';
import { formatLongDate } from '@/lib/date';
import { formatStudioLocation } from '@/lib/locations';
import { goBack } from '@/lib/navigation';
import { formatPhoneDisplay } from '@/lib/phone';
import { subscriptionKeyDate, subscriptionPhase } from '@/lib/subscription';
import { applyDocumentTheme, colors, layout, radius, resolveThemeMode, spacing } from '@/theme';

export function SettingsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session, signOut } = useAuth();
  const planKey = usePlanKey();
  const staffRole = session?.staffRole;
  const canEditBusiness = staffRoleCanAccessSettingsArea('business', staffRole);
  const canManageSubscription = staffRoleCanAccessSettingsArea('subscription', staffRole);
  const canManageStaff = staffRoleCanAccessSettingsArea('staff', staffRole);
  const canAccessDanger = staffRoleCanAccessSettingsArea('danger', staffRole);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const business = useBusiness();
  const settings = useBusinessSettings();
  const saveSettings = useSaveBusinessSettings();
  const subscription = useSubscription();
  const readOnly = useReadOnly();
  const whatsapp = useWhatsAppTemplates();
  const deleted = useDeletedCustomers();

  const phase = subscription.data ? subscriptionPhase(subscription.data) : null;
  const planValue = subscription.data ? subscriptionRowValue(subscription.data) : 'Checking…';
  const keyDate = subscription.data ? subscriptionKeyDate(subscription.data) : null;
  const planHint =
    phase === 'trialing' && keyDate
      ? `Trial ends ${formatLongDate(keyDate)}`
      : phase === 'active' && keyDate
        ? `Renews ${formatLongDate(keyDate)}`
        : phase === 'expired'
          ? 'Your records are readable; changes are paused'
          : undefined;

  const currentTheme = resolveThemeMode(settings.data?.theme);
  const isDarkMode = currentTheme === 'dark';

  function toggleDarkMode() {
    const next: ThemeMode = isDarkMode ? 'light' : 'dark';
    applyDocumentTheme(next);
    saveSettings.mutate(
      { theme: next },
      {
        onSuccess: () =>
          toast.show({
            message: next === 'dark' ? 'Dark mode turned on' : 'Light mode turned on',
            tone: 'success',
          }),
        onError: (error) => {
          applyDocumentTheme(currentTheme);
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(error).code],
            tone: 'danger',
            duration: 6000,
          });
        },
      },
    );
  }

  const studioRows: SettingsRow[] = [
    ...(canEditBusiness
      ? [
          {
            key: 'business',
            label: 'Business profile',
            icon: <StoreIcon size={20} color={colors.primary} />,
            hint: business.data ? formatPhoneDisplay(business.data.whatsappNumber) : undefined,
            value: business.data?.businessName,
            onPress: () => navigate('/settings/business'),
            accessibilityHint: 'Name, logo, WhatsApp number, socials',
          },
        ]
      : []),
    {
      key: 'preferences',
      label: 'Preferences',
      icon: <SlidersIcon size={20} color={colors.info} />,
      value: business.data
        ? `${business.data.preferredUnit === 'inches' ? 'Inches' : 'Centimetres'} · ${
            isDarkMode ? 'Dark' : 'Light'
          }`
        : undefined,
      onPress: () => navigate('/settings/preferences'),
      accessibilityHint: 'Appearance, units, reminder time',
    },
    {
      key: 'categories',
      label: 'Garments & fields',
      icon: <ScissorsIcon size={20} color={colors.success} />,
      value: 'Standard + yours',
      onPress: () => navigate('/settings/categories'),
      accessibilityHint: 'The garments you measure and the fields in each',
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp messages',
      icon: <MessageCircleIcon size={20} color={colors.whatsappDeep} />,
      value: whatsapp.data ? `${whatsapp.data.length} templates` : undefined,
      onPress: () => navigate('/settings/whatsapp-templates'),
      accessibilityHint: 'Edit the messages you send customers',
    },
  ];

  const planRows: SettingsRow[] = [
    ...(canManageSubscription
      ? [
          {
            key: 'subscription',
            label: 'Subscription & billing',
            icon: <CreditCardIcon size={20} color={colors.warning} />,
            value: planValue,
            hint: planHint,
            onPress: () => navigate('/settings/subscription'),
          },
        ]
      : []),
    ...(canManageStaff
      ? [
          {
            key: 'staff',
            label: 'Staff & team',
            icon: <UserPlusIcon size={20} color={colors.primaryDeep} />,
            value: planSupportsStaff(planKey) ? 'Manage seats' : 'Premium',
            hint: 'Tailor, supervisor & secretary accounts',
            onPress: () => navigate('/settings/staff'),
          },
        ]
      : []),
    {
      key: 'referral',
      label: 'Refer & earn',
      icon: <GiftIcon size={20} color={colors.primary} />,
      value: business.data?.referralCode,
      onPress: () => navigate('/settings/referral'),
    },
  ];

  const dataRows: SettingsRow[] = [
    {
      key: 'export',
      label: 'Export my data',
      icon: <DownloadIcon size={20} color={colors.success} />,
      value: 'CSV or JSON',
      onPress: () => navigate('/settings/export'),
    },
    {
      key: 'trash',
      label: 'Recently deleted',
      icon: <TrashIcon size={20} color={colors.inkMuted} />,
      value: deleted.data?.length ? `${deleted.data.length}` : 'Empty',
      onPress: () => navigate('/trash'),
      accessibilityHint: 'Restore a deleted customer or delete permanently',
    },
    ...(canAccessDanger
      ? [
          {
            key: 'danger',
            label: 'Danger zone',
            icon: <AlertTriangleIcon size={20} color={colors.danger} />,
            hint: 'Sign out everywhere, delete account',
            destructive: true,
            onPress: () => navigate('/settings/danger'),
          },
        ]
      : []),
  ];

  async function leave() {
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
    <Screen contentStyle={{ paddingTop: spacing.lg, gap: spacing.lg }} bottomPadding={spacing.xxl + layout.tabBarHeight}>
      <button
        type="button"
        aria-label="Back to More"
        onClick={() => goBack(navigate, '/more')}
        style={{
          minHeight: layout.touchTarget,
          display: 'inline-flex',
          alignItems: 'center',
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <AppText variant="label" weight="semiBold" color={colors.primary}>
          ← More
        </AppText>
      </button>

      <AppText variant="h1">Settings</AppText>

      {business.isError ? (
        <Card>
          <AppText variant="body" color={colors.danger}>
            {repositoryErrorCopy[toRepositoryError(business.error).code]}
          </AppText>
          <div style={{ alignItems: 'flex-start', paddingTop: spacing.md }}>
            <Button
              label="Try again"
              variant="secondary"
              fullWidth={false}
              onPress={() => void business.refetch()}
            />
          </div>
        </Card>
      ) : null}

      {readOnly ? <ReadOnlyBanner onRenew={() => navigate('/settings/subscription')} /> : null}

      {business.isLoading ? (
        <SkeletonList rows={2} />
      ) : business.data ? (
        <Card
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
          accent="gold"
          onPress={canEditBusiness ? () => navigate('/settings/business') : undefined}
          accessibilityLabel={`Business profile for ${business.data.businessName}`}
        >
          <Avatar name={business.data.businessName} uri={business.data.logoUrl} size="lg" />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="label">{business.data.businessName}</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {formatPhoneDisplay(business.data.whatsappNumber)}
            </AppText>
            <AppText variant="caption" color={colors.inkSubtle}>
              {formatStudioLocation(business.data)
                ? `${formatStudioLocation(business.data)} · Code ${business.data.referralCode}`
                : `Referral code ${business.data.referralCode}`}
            </AppText>
          </div>
          {canEditBusiness ? <ChevronRightIcon size={16} color={colors.inkSubtle} /> : null}
        </Card>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <AppText variant="micro" color={colors.inkSubtle}>
          Appearance
        </AppText>
        <Card style={{ paddingTop: spacing.md, paddingBottom: spacing.md }}>
          <button
            type="button"
            role="switch"
            aria-checked={isDarkMode}
            aria-label="Dark mode"
            onClick={toggleDarkMode}
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              background: 'none',
              border: 'none',
              padding: 0,
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isDarkMode ? (
                <MoonIcon size={20} color={colors.primary} />
              ) : (
                <SunIcon size={20} color={colors.gold} />
              )}
            </span>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
              <AppText variant="body">Dark mode</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Midnight slate look for low-light studio work
              </AppText>
            </div>
            <span
              aria-hidden="true"
              style={{
                width: 48,
                height: 28,
                borderRadius: radius.full,
                backgroundColor: isDarkMode ? colors.primarySoft : colors.borderStrong,
                padding: 3,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: isDarkMode ? 'flex-end' : 'flex-start',
                transition: 'background-color 140ms ease',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: radius.full,
                  backgroundColor: isDarkMode ? colors.primary : colors.surface,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }}
              />
            </span>
          </button>
        </Card>
      </div>

      <SettingsSection title="Studio" rows={studioRows} />
      <SettingsSection title="Plan" rows={planRows} />
      <SettingsSection
        title="Data"
        rows={dataRows}
        footnote={`Deleted customers stay recoverable for 30 days. ${
          deleted.data?.length ? `${deleted.data.length} in the bin.` : 'The bin is empty.'
        }`}
      />

      <Button label="Sign out" variant="secondary" onPress={() => setConfirmSignOut(true)} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, marginTop: spacing.sm }}>
        <AppText variant="caption" color={colors.inkSubtle} center>
          DIOKS FashionSuite
        </AppText>
        <AppText variant="caption" color={colors.inkSubtle} center>
          {business.data
            ? `${business.data.businessName} · ${formatStudioLocation(business.data)}`
            : 'DIOKS TAILORS'}
        </AppText>
      </div>

      <ConfirmDialog
        visible={confirmSignOut}
        title="Sign out of DIOKS?"
        message="Your customers, measurements, and jobs stay saved on this device. You can sign back in anytime."
        confirmLabel="Sign out"
        destructive
        loading={signingOut}
        onConfirm={() => void leave()}
        onCancel={() => setConfirmSignOut(false)}
      />
    </Screen>
  );
}
