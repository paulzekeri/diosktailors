import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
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

/**
 * Screen 41 — the paywall.
 *
 * Reached from the read-only banner, the settings plan row and every blocked
 * write. It shows the same phase the data layer uses, so "Expired" here means the
 * repository is refusing writes too. Renewal is a mock until Paystack (P13).
 */
export default function PaywallScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_bottom' }} />
      <Wash variant="hero" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => goBack(router, '/')}
          hitSlop={10}
          style={styles.close}
        >
          <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
            ✕ Close
          </AppText>
        </Pressable>

        {subscription.isLoading || !sub ? (
          <SkeletonList rows={3} />
        ) : (
          <>
            <View style={styles.header}>
              <AppText variant="h1">{writable ? 'Your plan' : READ_ONLY_COPY.title}</AppText>
              <AppText variant="body" color={colors.inkMuted}>
                {writable ? 'Everything is unlocked. Here is where you stand.' : READ_ONLY_COPY.banner}
              </AppText>
            </View>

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
              <Card style={styles.card}>
                <AppText variant="h3">You&apos;re all set</AppText>
                <AppText variant="body" color={colors.inkMuted}>
                  Creating, editing and deleting all work right now.
                </AppText>
                <Button label="Back to my records" onPress={() => goBack(router, '/')} />
              </Card>
            ) : (
              <>
                <Card style={styles.card}>
                  <View style={styles.priceRow}>
                    <AppText variant="display" weight="bold" tabular>
                      {formatNaira(PLAN_PRICE_NGN)}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      per month
                    </AppText>
                  </View>
                  <AppText variant="caption" color={colors.inkSubtle}>
                    One plan, every feature. Price placeholder until the plan is signed off (D-03).
                  </AppText>
                  <Button label={READ_ONLY_COPY.action} onPress={renewNow} loading={renew.isPending} />
                  <Button
                    label="View my records (read-only)"
                    variant="secondary"
                    onPress={() => router.replace('/')}
                  />
                </Card>

                <Card tone="muted" style={styles.card}>
                  <AppText variant="micro" color={colors.inkSubtle}>
                    What read-only means
                  </AppText>
                  {REASSURANCE.map((line) => (
                    <View key={line} style={styles.line}>
                      <AppText variant="caption" weight="semiBold" color={colors.success}>
                        ✓
                      </AppText>
                      <AppText variant="body" color={colors.inkMuted} style={styles.lineCopy}>
                        {line}
                      </AppText>
                    </View>
                  ))}
                </Card>

                <AppText variant="caption" color={colors.inkSubtle} center>
                  Mock checkout: renewal takes effect immediately in this build. Paystack arrives in Phase 13.
                </AppText>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  close: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xs },
  card: { gap: spacing.md },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  lineCopy: { flex: 1 },
});
