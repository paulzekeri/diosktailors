import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { DueIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import type { DueGroup, DueItem, DueKind } from '@/features/due/engine';
import { useDueItems } from '@/features/due/queries';
import { useReminderStatus } from '@/features/due/ReminderScheduler';
import { WhatsAppSheet } from '@/features/whatsapp/WhatsAppSheet';
import { dueLabel, formatShortDate } from '@/lib/date';
import { colors, layout, radius, spacing } from '@/theme';

const KIND_LABEL: Record<DueKind, string> = {
  delivery: 'Delivery',
  follow_up: 'Ready for pickup',
  birthday: 'Birthday',
  anniversary: 'Anniversary',
};

/** A celebration has no job name, so never print the customer twice. */
function rowTitle(item: DueItem): string {
  return item.projectName ?? KIND_LABEL[item.kind];
}

function rowSubtitle(item: DueItem): string {
  return item.projectName ? `${item.customerName} · ${KIND_LABEL[item.kind]}` : item.customerName;
}

/**
 * Screen 17 — Due. Built on the engine (`features/due/engine.ts`), so overdue,
 * today and this week are answered in the studio's timezone, follow-ups are the
 * finished jobs waiting to be collected, and every row can send the business's
 * saved WhatsApp message. Notification state is explained rather than hidden.
 */
export default function DueScreen() {
  const router = useRouter();
  const due = useDueItems(7);
  const reminders = useReminderStatus();
  const [waItem, setWaItem] = useState<DueItem | null>(null);

  const total = due.items.length;

  function renderGroup(group: DueGroup, title: string, items: DueItem[], tone: string) {
    if (items.length === 0) return null;

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="h3">{title}</AppText>
          <AppText variant="caption" weight="semiBold" color={tone}>
            {items.length}
          </AppText>
        </View>

        {items.map((item) => (
          <Card key={item.id} style={styles.row} accent={group === 'overdue' ? 'danger' : undefined}>
            {group === 'overdue' ? (
              <View style={styles.numeral}>
                <AppText variant="h2" weight="bold" tabular color={colors.danger}>
                  {Math.abs(item.daysUntil)}
                </AppText>
                <AppText variant="caption" color={colors.danger}>
                  {Math.abs(item.daysUntil) === 1 ? 'day late' : 'days late'}
                </AppText>
              </View>
            ) : null}

            <View style={styles.rowCopy}>
              <AppText variant="label" numberOfLines={1}>
                {rowTitle(item)}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted} numberOfLines={2}>
                {rowSubtitle(item)}
                {group === 'overdue' ? ` · due ${formatShortDate(item.dueOn)}` : ''}
              </AppText>
              <View style={styles.meta}>
                {group === 'overdue' ? (
                  <View />
                ) : (
                  <AppText variant="caption" color={colors.inkMuted}>
                    {dueLabel(item.daysUntil)}
                  </AppText>
                )}
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Message ${item.customerName} on WhatsApp`}
                    onPress={() => setWaItem(item)}
                    hitSlop={8}
                    style={styles.rowAction}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.whatsappDeep}>
                      WhatsApp
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.customerName}`}
                    onPress={() => router.push(`/customers/${item.customerId}` as never)}
                    hitSlop={8}
                    style={styles.rowAction}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      View details
                    </AppText>
                  </Pressable>
                </View>
              </View>
            </View>

            {group === 'overdue' ? <StatusPill status="overdue" /> : null}
          </Card>
        ))}
      </View>
    );
  }

  return (
    <Screen contentStyle={styles.content} bottomPadding={spacing.xxl + layout.tabBarHeight}>
      <View style={styles.header}>
        <AppText variant="h1">Due</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          {due.isLoading
            ? 'Loading…'
            : total === 0
              ? 'Nothing in the next 7 days'
              : `${total} ${total === 1 ? 'item' : 'items'} in the next 7 days`}
        </AppText>
      </View>

      {due.isLoading ? (
        <SkeletonList rows={4} />
      ) : due.isError ? (
        <EmptyState
          tone="error"
          icon={<DueIcon size={26} color={colors.danger} />}
          title="Could not load what is due"
          description={repositoryErrorCopy[toRepositoryError(due.error).code]}
          actionLabel="Try again"
          onAction={() => due.refetch()}
        />
      ) : total === 0 ? (
        <EmptyState
          icon={<DueIcon size={26} color={colors.primary} />}
          title="All clear"
          description="No deliveries, pickups, birthdays or anniversaries in the next seven days."
          actionLabel="See projects"
          onAction={() => router.push('/projects' as never)}
        />
      ) : (
        <>
          {renderGroup('overdue', 'Overdue', due.groups.overdue, colors.danger)}
          {renderGroup('today', 'Today', due.groups.today, colors.primary)}
          {renderGroup('week', 'This week', due.groups.week, colors.inkMuted)}
        </>
      )}

      <ReminderStatusCard
        permission={reminders.permission}
        enabled={reminders.enabled}
        reminderTime={reminders.reminderTime}
        onPreferences={() => router.push('/settings/preferences' as never)}
      />

      <WhatsAppSheet item={waItem} onClose={() => setWaItem(null)} />
    </Screen>
  );
}

/** One honest line about why a reminder may not arrive. */
function ReminderStatusCard({
  permission,
  enabled,
  reminderTime,
  onPreferences,
}: {
  permission: ReturnType<typeof useReminderStatus>['permission'];
  enabled: boolean;
  reminderTime: string;
  onPreferences: () => void;
}) {
  if (permission === 'unsupported') {
    return (
      <Card tone="muted" style={styles.statusCard}>
        <AppText variant="label">Reminders in this browser</AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          Device notifications need the installed app. Here this list and the one-tap WhatsApp messages are your
          reminders.
        </AppText>
      </Card>
    );
  }

  if (permission === 'denied') {
    return (
      <Card tone="muted" accent="danger" style={styles.statusCard}>
        <AppText variant="label">Notifications are blocked</AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          Allow notifications for DIOKS in your phone settings to get the daily nudge.
        </AppText>
        <View style={styles.statusAction}>
          <Button
            label="Open phone settings"
            variant="secondary"
            fullWidth={false}
            onPress={() => void Linking.openSettings()}
          />
        </View>
      </Card>
    );
  }

  if (!enabled) {
    return (
      <Card tone="muted" style={styles.statusCard}>
        <AppText variant="label">Reminders are off</AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          Turn them on to be nudged at {reminderTime} — this list always works without them.
        </AppText>
        <View style={styles.statusAction}>
          <Button label="Open preferences" variant="secondary" fullWidth={false} onPress={onPreferences} />
        </View>
      </Card>
    );
  }

  return (
    <AppText variant="caption" color={colors.inkSubtle} center>
      Reminders on · nearest 20 scheduled for {reminderTime}
    </AppText>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg, gap: spacing.lg },
  header: { gap: spacing.xxs },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.rowHeight },
  numeral: {
    minWidth: 52,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    backgroundColor: colors.dangerSoft,
  },
  rowCopy: { flex: 1, gap: spacing.xxs },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  /** Inline links still need a 44px target — RN Web ignores `hitSlop`. */
  rowAction: { minHeight: layout.touchTarget, justifyContent: 'center' },
  statusCard: { gap: spacing.xs },
  statusAction: { alignItems: 'flex-start', paddingTop: spacing.sm },
});
