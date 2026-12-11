import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { ChevronRightIcon, DueIcon, MessageCircleIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { groupDueItems, type DueGroup, type DueItem, type DueKind } from '@/features/due/engine';
import { useDueItems } from '@/features/due/queries';
import { useReminderStatus } from '@/features/due/ReminderScheduler';
import { useProjects } from '@/features/projects/queries';
import { WhatsAppSheet } from '@/features/whatsapp/WhatsAppSheet';
import { dueLabel, formatShortDate } from '@/lib/date';
import { colors, layout, radius, spacing } from '@/theme';

const KIND_LABEL: Record<DueKind, string> = {
  start: 'Scheduled start',
  delivery: 'Delivery',
  follow_up: 'Ready for pickup',
  birthday: 'Birthday',
  anniversary: 'Anniversary',
};

function rowTitle(item: DueItem): string {
  return item.projectName ?? KIND_LABEL[item.kind];
}

function rowSubtitle(item: DueItem): string {
  return item.projectName ? `${item.customerName} · ${KIND_LABEL[item.kind]}` : item.customerName;
}

export function DuePage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const myStaffId = session?.staffMemberId;
  const isTailorStaff = session?.staffRole === 'tailor';
  const [assignedToMe, setAssignedToMe] = useState<boolean>(Boolean(isTailorStaff && myStaffId));

  const due = useDueItems(7);
  const projectsQuery = useProjects('all');
  const reminders = useReminderStatus();
  const [waItem, setWaItem] = useState<DueItem | null>(null);

  const myProjectIds = useMemo(() => {
    if (!myStaffId) return new Set<string>();
    return new Set(
      (projectsQuery.data ?? [])
        .filter((p) => p.assignedStaffId === myStaffId)
        .map((p) => p.id),
    );
  }, [projectsQuery.data, myStaffId]);

  const scopedItems = useMemo(() => {
    if (!assignedToMe || !myStaffId) return due.items;
    return due.items.filter((item) => item.projectId && myProjectIds.has(item.projectId));
  }, [assignedToMe, myStaffId, due.items, myProjectIds]);

  const scopedGroups = useMemo(() => groupDueItems(scopedItems), [scopedItems]);

  const total = scopedItems.length;
  const overdueCount = scopedGroups.overdue.length;
  const todayCount = scopedGroups.today.length;
  const weekCount = scopedGroups.week.length;

  function renderGroup(group: DueGroup, title: string, items: DueItem[], tone: string) {
    if (items.length === 0) return null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="h3">{title}</AppText>
          <AppText variant="caption" weight="semiBold" tabular color={tone}>
            {items.length}
          </AppText>
        </div>

        {items.map((item) => (
          <Card
            key={item.id}
            style={{ flexDirection: 'column', gap: spacing.md }}
            accent={group === 'overdue' ? 'danger' : undefined}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              {group === 'overdue' ? (
                <div
                  style={{
                    minWidth: 52,
                    paddingTop: spacing.xs,
                    paddingBottom: spacing.xs,
                    paddingLeft: spacing.sm,
                    paddingRight: spacing.sm,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: radius.sm,
                    backgroundColor: colors.dangerSoft,
                    flexShrink: 0,
                  }}
                >
                  <AppText variant="h2" weight="bold" tabular color={colors.danger}>
                    {Math.abs(item.daysUntil)}
                  </AppText>
                  <AppText variant="caption" color={colors.danger}>
                    {item.kind === 'start'
                      ? Math.abs(item.daysUntil) === 1
                        ? 'day past'
                        : 'days past'
                      : Math.abs(item.daysUntil) === 1
                        ? 'day late'
                        : 'days late'}
                  </AppText>
                </div>
              ) : null}

              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                <AppText variant="label" numberOfLines={1}>
                  {rowTitle(item)}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted} numberOfLines={2}>
                  {rowSubtitle(item)}
                  {group === 'overdue'
                    ? ` · ${item.kind === 'start' ? 'start' : 'due'} ${formatShortDate(item.dueOn)}`
                    : ` · ${dueLabel(item.daysUntil)}`}
                </AppText>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.sm,
                paddingTop: spacing.xs,
                borderTop: `1px solid ${colors.hairline}`,
              }}
            >
              <button
                type="button"
                className="dioks-btn"
                aria-label={`Message ${item.customerName} on WhatsApp`}
                onClick={() => setWaItem(item)}
                style={{
                  minHeight: layout.touchTarget - 4,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.sm,
                  backgroundColor: colors.successSoft,
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <MessageCircleIcon size={16} color={colors.whatsappDeep} />
                <AppText variant="caption" weight="semiBold" color={colors.whatsappDeep}>
                  WhatsApp
                </AppText>
              </button>

              <button
                type="button"
                className="dioks-row-btn"
                aria-label={item.projectId ? `Open ${item.projectName ?? 'job'}` : `Open ${item.customerName}`}
                onClick={() => navigate(item.projectId ? `/projects/${item.projectId}` : `/customers/${item.customerId}`)}
                style={{
                  minHeight: layout.touchTarget - 4,
                  paddingLeft: spacing.sm,
                  paddingRight: spacing.xs,
                  borderRadius: radius.sm,
                  backgroundColor: 'transparent',
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                <AppText variant="caption" weight="semiBold" color={colors.primary}>
                  {item.projectId ? 'View job' : 'View customer'}
                </AppText>
                <ChevronRightIcon size={15} color={colors.primary} />
              </button>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.lg, gap: spacing.lg }} bottomPadding={spacing.xxl}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">Due</AppText>
        <AppText variant="body" color={colors.inkMuted} tabular>
          {due.isLoading
            ? 'Loading…'
            : total === 0
              ? 'Nothing in the next 7 days'
              : [
                  overdueCount > 0 ? `${overdueCount} overdue` : null,
                  todayCount > 0 ? `${todayCount} today` : null,
                  weekCount > 0 ? `${weekCount} this week` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
        </AppText>
      </div>

      {myStaffId ? (
        <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
          {[
            { id: 'mine', label: 'Assigned to me', active: assignedToMe, onPress: () => setAssignedToMe(true) },
            { id: 'all', label: 'All studio', active: !assignedToMe, onPress: () => setAssignedToMe(false) },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onPress}
              style={{
                minHeight: 38,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                borderRadius: radius.full,
                border: `1px solid ${chip.active ? colors.primary : colors.border}`,
                backgroundColor: chip.active ? colors.primaryTint : colors.surface,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <AppText
                variant="caption"
                weight="semiBold"
                color={chip.active ? colors.primaryDeep : colors.inkMuted}
              >
                {chip.label}
              </AppText>
            </button>
          ))}
        </div>
      ) : null}

      {due.isLoading ? (
        <SkeletonList rows={4} />
      ) : due.isError ? (
        <EmptyState
          tone="error"
          icon={<DueIcon size={26} color={colors.danger} />}
          title="Could not load what is due"
          description={repositoryErrorCopy[toRepositoryError(due.error).code]}
          actionLabel="Try again"
          onAction={() => void due.refetch()}
        />
      ) : total === 0 ? (
        <EmptyState
          icon={<DueIcon size={26} color={colors.primary} />}
          title="All clear"
          description={
            assignedToMe
              ? 'No assigned jobs due in the next seven days.'
              : 'No deliveries, pickups, birthdays or anniversaries in the next seven days.'
          }
          actionLabel="See projects"
          onAction={() => navigate('/projects')}
        />
      ) : (
        <>
          {renderGroup('overdue', 'Overdue', scopedGroups.overdue, colors.danger)}
          {renderGroup('today', 'Today', scopedGroups.today, colors.primary)}
          {renderGroup('week', 'This week', scopedGroups.week, colors.inkMuted)}
        </>
      )}

      <ReminderStatusCard
        permission={reminders.permission}
        enabled={reminders.enabled}
        reminderTime={reminders.reminderTime}
        onPreferences={() => navigate('/settings/preferences')}
      />

      <WhatsAppSheet item={waItem} onClose={() => setWaItem(null)} />
    </Screen>
  );
}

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
      <Card tone="muted" style={{ gap: spacing.xs }}>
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
      <Card tone="muted" accent="danger" style={{ gap: spacing.xs }}>
        <AppText variant="label">Notifications are blocked</AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          Allow notifications for DIOKS in your browser settings to get the daily nudge.
        </AppText>
      </Card>
    );
  }

  if (!enabled) {
    return (
      <Card tone="muted" style={{ gap: spacing.xs }}>
        <AppText variant="label">Reminders are off</AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          Turn them on to be nudged at {reminderTime} — this list always works without them.
        </AppText>
        <div style={{ display: 'flex', alignItems: 'flex-start', paddingTop: spacing.sm }}>
          <Button label="Open preferences" variant="secondary" fullWidth={false} onPress={onPreferences} />
        </div>
      </Card>
    );
  }

  return (
    <AppText variant="caption" color={colors.inkSubtle} center>
      Reminders on · nearest 20 scheduled for {reminderTime}
    </AppText>
  );
}
