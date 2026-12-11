import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { UpgradePromptCard } from '@/components/ui/UpgradePromptCard';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { BusinessProfileForm } from '@/features/business/BusinessProfileForm';
import { toBusinessFormValues, toBusinessProfilePatch } from '@/features/business/validation';
import { staffRoleCanAccessSettingsArea } from '@/features/plans/entitlements';
import { useBusiness, useSaveBusiness } from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { goBack } from '@/lib/navigation';
import { colors, layout, spacing } from '@/theme';

export function BusinessSettingsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session } = useAuth();

  const readOnly = useReadOnly();
  const business = useBusiness();
  const save = useSaveBusiness();

  if (!staffRoleCanAccessSettingsArea('business', session?.staffRole)) {
    return (
      <UpgradePromptCard
        roleRestricted
        title="Studio profile is restricted"
        description="Your Tailor staff account cannot edit studio business details or WhatsApp contact numbers."
        backTo="/settings"
        backLabel="← Settings"
      />
    );
  }

  if (readOnly) return <PaywallNotice backTo="/settings" />;

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
      <button
        type="button"
        aria-label="Back to settings"
        onClick={() => goBack(navigate, '/settings')}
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
          ← Settings
        </AppText>
      </button>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">Business profile</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          What customers see when you message them. Changes apply everywhere immediately.
        </AppText>
      </div>

      {business.isLoading ? (
        <SkeletonList rows={3} />
      ) : business.isError || !business.data ? (
        <EmptyState
          tone="error"
          title="Could not load your business"
          description={repositoryErrorCopy[toRepositoryError(business.error).code]}
          actionLabel="Try again"
          onAction={() => void business.refetch()}
        />
      ) : (
        <BusinessProfileForm
          key={business.data.id}
          initial={toBusinessFormValues(business.data)}
          submitLabel="Save changes"
          busy={save.isPending}
          onSubmit={(values) =>
            save.mutate(toBusinessProfilePatch(values), {
              onSuccess: () => toast.show({ message: 'Business profile saved', tone: 'success' }),
              onError: (error) =>
                toast.show({
                  message: repositoryErrorCopy[toRepositoryError(error).code],
                  tone: 'danger',
                  duration: 6000,
                }),
            })
          }
          footer={
            <button
              type="button"
              aria-label="Back to settings"
              onClick={() => goBack(navigate, '/settings')}
              style={{
                minHeight: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" color={colors.inkMuted} center>
                Done
              </AppText>
            </button>
          }
        />
      )}
    </Screen>
  );
}
