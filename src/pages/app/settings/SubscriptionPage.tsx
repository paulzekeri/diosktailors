import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { CheckIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useBusiness } from '@/features/settings/queries';
import { useRenewSubscription, useSubscription } from '@/features/subscription/queries';
import { formatLongDate, formatNaira } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import {
  subscriptionDaysLeft,
  subscriptionKeyDate,
  subscriptionPhase,
  subscriptionStatusLabel,
} from '@/lib/subscription';
import { colors, layout, spacing } from '@/theme';

const PLAN_PRICE_NGN = 2500;

const INCLUDED = [
  'Unlimited customers and measurement versions',
  'Projects, statuses, archives and attachments',
  'WhatsApp messages and delivery reminders',
  'Templates you can rename and extend',
  'Export of everything you have stored',
] as const;

export function SubscriptionPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const subscription = useSubscription();
  const business = useBusiness();
  const renew = useRenewSubscription();

  const sub = subscription.data;
  const phase = sub ? subscriptionPhase(sub) : null;
  const days = sub ? subscriptionDaysLeft(sub) : 0;
  const keyDate = sub ? subscriptionKeyDate(sub) : null;
  const readOnly = phase === 'expired' || phase === 'cancelled';

  const detail = !sub
    ? ''
    : phase === 'trialing'
      ? `Everything is unlocked for ${days === 1 ? '1 more day' : `${days} more days`}.`
      : phase === 'active'
        ? keyDate
          ? `Active until ${formatLongDate(keyDate)}.`
          : 'Active.'
        : phase === 'cancelled'
          ? 'Cancelled. Records stay readable; changes are paused.'
          : 'Read-only. Records stay readable; changes are paused.';

  function renewNow() {
    renew.mutate(undefined, {
      onSuccess: () => toast.show({ message: 'Subscription renewed for 30 days', tone: 'success' }),
      onError: (error) =>
        toast.show({
          message: repositoryErrorCopy[toRepositoryError(error).code],
          tone: 'danger',
          duration: 6000,
        }),
    });
  }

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
        <AppText variant="h1">Subscription</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          One plan, every feature. No add-ons, no per-customer fees.
        </AppText>
      </div>

      {subscription.isLoading ? (
        <SkeletonList rows={2} />
      ) : subscription.isError || !sub ? (
        <EmptyState
          tone="error"
          title="Could not load your subscription"
          description={repositoryErrorCopy[toRepositoryError(subscription.error).code]}
          actionLabel="Try again"
          onAction={() => void subscription.refetch()}
        />
      ) : (
        <>
          <Card
            tone={readOnly ? 'muted' : 'brand'}
            accent={readOnly ? 'danger' : undefined}
            style={{ gap: spacing.xs }}
            texture
          >
            <AppText variant="micro" color={readOnly ? colors.danger : colors.primary}>
              {subscriptionStatusLabel(sub)}
            </AppText>
            <AppText variant="h2">{sub.planName}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {detail}
            </AppText>
            {phase === 'trialing' && keyDate ? (
              <AppText variant="caption" color={colors.inkMuted}>
                Trial ends {formatLongDate(keyDate)} · {formatNaira(PLAN_PRICE_NGN)}/month afterwards
              </AppText>
            ) : null}
          </Card>

          <Card style={{ gap: spacing.md }}>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
              <AppText variant="display" weight="bold" tabular>
                {formatNaira(PLAN_PRICE_NGN)}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                per month
              </AppText>
            </div>
            <AppText variant="caption" color={colors.inkSubtle}>
              Everything included — no charge is made in this preview.
            </AppText>

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              {INCLUDED.map((item) => (
                <div key={item} style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                  <CheckIcon size={16} color={colors.success} />
                  <AppText variant="body" color={colors.inkMuted} style={{ flex: 1 }}>
                    {item}
                  </AppText>
                </div>
              ))}
            </div>
          </Card>

          <Button
            label={readOnly ? 'Renew subscription' : 'Add another 30 days'}
            onPress={renewNow}
            loading={renew.isPending}
          />
          <AppText variant="caption" color={colors.inkSubtle} center>
            Preview mode: renewal applies immediately, and your saved records are never removed.
          </AppText>

          <Card style={{ gap: spacing.sm }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              Account
            </AppText>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
              <AppText variant="caption" color={colors.inkMuted}>
                Business
              </AppText>
              <AppText variant="body">{business.data?.businessName ?? '—'}</AppText>
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
              <AppText variant="caption" color={colors.inkMuted}>
                Status
              </AppText>
              <AppText variant="body">{subscriptionStatusLabel(sub)}</AppText>
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
              <AppText variant="caption" color={colors.inkMuted}>
                {phase === 'trialing' ? 'Trial ends' : 'Period ends'}
              </AppText>
              <AppText variant="body">{keyDate ? formatLongDate(keyDate) : '—'}</AppText>
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
              <AppText variant="caption" color={colors.inkMuted}>
                Payments
              </AppText>
              <AppText variant="body">
                {phase === 'trialing' ? 'None yet — free trial' : 'Preview renewal'}
              </AppText>
            </div>
          </Card>

          <button
            type="button"
            aria-label="Open the referral screen"
            onClick={() => navigate('/settings/referral')}
            style={{
              minHeight: layout.touchTarget,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <AppText variant="caption" weight="semiBold" color={colors.primary}>
              Invite another tailor and see your referral code
            </AppText>
          </button>
        </>
      )}
    </Screen>
  );
}
