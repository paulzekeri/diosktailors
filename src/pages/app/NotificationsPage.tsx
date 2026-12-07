import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { BellIcon, ChevronRightIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useDueItems } from '@/features/due/queries';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { reminderCopy } from '@/lib/reminderCopy';
import { colors, layout, spacing } from '@/theme';

/**
 * In-app notification feed computed from the due engine for the next 7 days.
 */
export function NotificationsPage() {
  const navigate = useNavigate();
  const due = useDueItems(7);

  const error = due.isError ? repositoryErrorCopy[toRepositoryError(due.error).code] : null;

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}>
      <div style={{ minHeight: layout.touchTarget, display: 'flex', alignItems: 'center' }}>
        <button
          type="button"
          aria-label="Back"
          onClick={() => goBack(navigate, '/home')}
          style={{
            minHeight: layout.touchTarget,
            display: 'inline-flex',
            alignItems: 'center',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Back
          </AppText>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="h1">Notifications</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Deliveries, ready pickups, and customer celebrations in the next seven days.
        </AppText>
      </div>

      {due.isLoading ? (
        <SkeletonList rows={4} />
      ) : error ? (
        <EmptyState
          tone="error"
          icon={<BellIcon size={26} color={colors.danger} />}
          title="Could not load notifications"
          description={error}
          actionLabel="Try again"
          onAction={due.refetch}
        />
      ) : due.items.length === 0 ? (
        <EmptyState
          icon={<BellIcon size={26} color={colors.primary} />}
          title="Nothing needs you"
          description="No delivery, pickup or celebration falls inside the next seven days."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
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
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
                accent={item.daysUntil < 0 ? 'danger' : undefined}
                onPress={() => navigate(`/customers/${item.customerId}`)}
              >
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="label" weight="semiBold" numberOfLines={1}>
                    {copy.title}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {copy.body}
                  </AppText>
                </div>
                <AppText variant="caption" tabular color={item.daysUntil < 0 ? colors.danger : colors.inkSubtle}>
                  {formatShortDate(item.dueOn)}
                </AppText>
                <ChevronRightIcon size={16} color={colors.inkSubtle} />
              </Card>
            );
          })}
        </div>
      )}
    </Screen>
  );
}
