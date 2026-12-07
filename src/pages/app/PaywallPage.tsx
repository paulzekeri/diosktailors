import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { CheckIcon, CloseIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { READ_ONLY_COPY } from '@/features/subscription/copy';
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

const REASSURANCE = [
  'Nothing is deleted when a subscription lapses.',
  'Every record stays readable, including photos and measurement history.',
  'Renewing restores editing immediately — no re-import, no re-entry.',
] as const;

export function PaywallPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const subscription = useSubscription();
  const renew = useRenewSubscription();

  const sub = subscription.data;
  const phase = sub ? subscriptionPhase(sub) : null;
  const keyDate = sub ? subscriptionKeyDate(sub) : null;
  const days = sub ? subscriptionDaysLeft(sub) : 0;
  const writable = phase === 'trialing' || phase === 'active';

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
    <Screen ambience="hero" contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}>
      <button
        type="button"
        aria-label="Close"
        onClick={() => goBack(navigate, '/home')}
        style={{
          minHeight: layout.touchTarget,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <CloseIcon size={16} color={colors.inkMuted} />
        <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
          Close
        </AppText>
      </button>

      {subscription.isLoading || !sub ? (
        <SkeletonList rows={3} />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="h1">{writable ? 'Your plan' : READ_ONLY_COPY.title}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {writable ? 'Everything is unlocked. Here is where you stand.' : READ_ONLY_COPY.banner}
            </AppText>
          </div>

          <Card tone={writable ? 'brand' : 'muted'} accent={writable ? undefined : 'danger'} texture>
            <AppText variant="micro" color={writable ? colors.primary : colors.danger}>
              {subscriptionStatusLabel(sub)}
            </AppText>
            <AppText variant="h2">{sub.planName}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {phase === 'trialing'
                ? `${days === 1 ? '1 day' : `${days} days`} left on your free trial.`
                : phase === 'active'
                  ? keyDate
                    ? `Paid until ${formatLongDate(keyDate)}.`
                    : 'Active.'
                  : 'Read-only until you renew.'}
            </AppText>
          </Card>

          {writable ? (
            <Card style={{ gap: spacing.md }}>
              <AppText variant="h3">You&apos;re all set</AppText>
              <AppText variant="body" color={colors.inkMuted}>
                Creating, editing and deleting all work right now.
              </AppText>
              <Button label="Back to my records" onPress={() => goBack(navigate, '/home')} />
            </Card>
          ) : (
            <>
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
                  One simple plan with every studio feature included.
                </AppText>
                <Button label={READ_ONLY_COPY.action} onPress={renewNow} loading={renew.isPending} />
                <Button
                  label="View my records (read-only)"
                  variant="secondary"
                  onPress={() => navigate('/home', { replace: true })}
                />
              </Card>

              <Card tone="muted" style={{ gap: spacing.md }}>
                <AppText variant="micro" color={colors.inkSubtle}>
                  What read-only means
                </AppText>
                {REASSURANCE.map((line) => (
                  <div key={line} style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
                    <span style={{ marginTop: 2, display: 'flex', flexShrink: 0 }}>
                      <CheckIcon size={16} color={colors.success} />
                    </span>
                    <AppText variant="body" color={colors.inkMuted} style={{ flex: 1 }}>
                      {line}
                    </AppText>
                  </div>
                ))}
              </Card>

              <AppText variant="caption" color={colors.inkSubtle} center>
                Preview mode: renewal applies immediately so you can continue editing.
              </AppText>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
