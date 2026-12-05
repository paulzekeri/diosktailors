import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useDueItems } from '@/features/due/queries';
import { goBack } from '@/lib/navigation';
import { formatShortDate } from '@/lib/date';
import { reminderCopy } from '@/lib/reminderCopy';
import { colors, layout, spacing } from '@/theme';

/**
 * Screen 45 (§5.2a) — the **notification list** behind the bell (R2.3).
 *
 * Real push cannot exist before the backend (DEF-03), so this shows the in-app feed
 * the P8 due engine already computes: deliveries, pickups and celebrations inside the
 * next 7 days. It is honest about that in one line rather than promising an alert.
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const due = useDueItems(7);

  const error = due.isError ? repositoryErrorCopy[toRepositoryError(due.error).code] : null;

  return (
    <Screen>
      <View style={styles.topBar}>
        <AppText
          accessibilityRole="button"
          accessibilityLabel="Back"
          variant="label"
          weight="semiBold"
          color={colors.primary}
          onPress={() => goBack(router, '/home')}
        >
          ← Back
        </AppText>
      </View>

      <View style={styles.header}>
        <AppText variant="h1">Notifications</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          What needs you in the next seven days. Push alerts arrive after the backend.
        </AppText>
      </View>

      {due.isLoading ? (
        <SkeletonList rows={4} />
      ) : error ? (
        <EmptyState
          tone="error"
          title="Could not load notifications"
          description={error}
          actionLabel="Try again"
          onAction={due.refetch}
        />
      ) : due.items.length === 0 ? (
        <EmptyState
          title="Nothing needs you"
          description="No delivery, pickup or celebration falls inside the next seven days."
        />
      ) : (
        <View style={styles.list}>
          {due.items.map((item) => {
            const copy = reminderCopy({
              kind: item.kind,
              customerName: item.customerName,
              projectName: item.projectName,
              daysUntil: item.daysUntil,
            });
            return (
              <Card
                key={item.id}
                style={styles.row}
                onPress={() => router.push(`/customers/${item.customerId}` as never)}
              >
                <View style={styles.copy}>
                  <AppText variant="label" weight="semiBold">
                    {copy.title}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {copy.body}
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.inkSubtle}>
                  {formatShortDate(item.dueOn)}
                </AppText>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { minHeight: layout.touchTarget, justifyContent: 'center' },
  header: { gap: spacing.xs },
  list: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, gap: 2 },
});
