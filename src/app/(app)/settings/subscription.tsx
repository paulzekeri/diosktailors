import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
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

/** D-03: the price is still the agreed placeholder until the client signs it off. */
const PLAN_PRICE_NGN = 2500;

const INCLUDED = [
  'Unlimited customers and measurement versions',
  'Projects, statuses, archives and attachments',
  'WhatsApp messages and delivery reminders',
  'Templates you can rename and extend',
  'Export of everything you have stored',
] as const;

/**
 * Screen 36 — plan, status, dates and the mock renewal.
 *
 * The phase comes from `lib/subscription`, not the stored column, so a trial that
 * ended overnight already reads "Expired" here and in the paywall. Renewal writes
 * an active period (P13 replaces it with Paystack).
 */
export default function SubscriptionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          onPress={() => goBack(router, '/settings')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">Subscription</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            One plan, every feature. No add-ons, no per-customer fees.
          </AppText>
        </View>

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
              style={styles.statusCard}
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

            <Card style={styles.planCard}>
              <View style={styles.priceRow}>
                <AppText variant="display" weight="bold" tabular>
                  {formatNaira(PLAN_PRICE_NGN)}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  per month
                </AppText>
              </View>
              <AppText variant="caption" color={colors.inkSubtle}>
                Price placeholder until the plan is signed off (D-03). Nothing is charged in this preview
                build.
              </AppText>

              <View style={styles.included}>
                {INCLUDED.map((item) => (
                  <View key={item} style={styles.includedRow}>
                    <AppText variant="caption" weight="semiBold" color={colors.success}>
                      ✓
                    </AppText>
                    <AppText variant="body" color={colors.inkMuted} style={styles.includedCopy}>
                      {item}
                    </AppText>
                  </View>
                ))}
              </View>
            </Card>

            <Button
              label={readOnly ? 'Renew subscription' : 'Add another 30 days'}
              onPress={renewNow}
              loading={renew.isPending}
            />
            <AppText variant="caption" color={colors.inkSubtle} center>
              Mock checkout: renewal is instant here. Paystack goes live in Phase 13, where a failed payment
              changes nothing and never deletes data.
            </AppText>

            <Card style={styles.history}>
              <AppText variant="micro" color={colors.inkSubtle}>
                Account
              </AppText>
              <View style={styles.historyRow}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Business
                </AppText>
                <AppText variant="body">{business.data?.businessName ?? '—'}</AppText>
              </View>
              <View style={styles.historyRow}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Status
                </AppText>
                <AppText variant="body">{subscriptionStatusLabel(sub)}</AppText>
              </View>
              <View style={styles.historyRow}>
                <AppText variant="caption" color={colors.inkMuted}>
                  {phase === 'trialing' ? 'Trial ends' : 'Period ends'}
                </AppText>
                <AppText variant="body">{keyDate ? formatLongDate(keyDate) : '—'}</AppText>
              </View>
              <View style={styles.historyRow}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Payments
                </AppText>
                <AppText variant="body">
                  {phase === 'trialing' ? 'None yet — free trial' : 'Mock renewal'}
                </AppText>
              </View>
            </Card>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open the referral screen"
              onPress={() => router.push('/settings/referral' as never)}
              style={styles.link}
            >
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                Invite another tailor and see your referral code
              </AppText>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  statusCard: { gap: spacing.xs },
  planCard: { gap: spacing.md },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  included: { gap: spacing.sm },
  includedRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  includedCopy: { flex: 1 },
  history: { gap: spacing.sm },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  link: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
