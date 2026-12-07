import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import {
  ChevronRightIcon,
  MessageCircleIcon,
  PhoneIcon,
  PlusIcon,
  ScissorsIcon,
  ShareIcon,
} from '@/components/ui/icons';
import {
  categoriesForGender,
  repositoryErrorCopy,
  toRepositoryError,
  type Category,
  type CategoryMeasurement,
} from '@/data';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomer, useCustomerProjects } from '@/features/customers/queries';
import { useFinanceEntries } from '@/features/finance/queries';
import { projectPaymentSummary } from '@/features/finance/summary';
import { CategoryChooser } from '@/features/measurements/CategoryChooser';
import { ShareMeasurementsSheet } from '@/features/measurements/ShareMeasurementsSheet';
import { useCustomerMeasurements } from '@/features/measurements/queries';
import { formatMonthDay, formatNaira, formatShortDate } from '@/lib/date';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { formatPhoneDisplay, whatsappUrl } from '@/lib/phone';
import { pillStatus } from '@/lib/projectStatus';
import { colors, layout, radius, shadows, spacing } from '@/theme';

type Segment = 'measurements' | 'projects' | 'details';

/**
 * Customer profile with contact actions and Measurements / Jobs / Details segments.
 */
export function CustomerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [segment, setSegment] = useState<Segment>('measurements');
  const [chooserOpen, setChooserOpen] = useState(false);

  const customer = useCustomer(id);
  const projects = useCustomerProjects(id);
  const measurements = useCustomerMeasurements(id);
  const categories = useLiveCategories();
  const financeEntries = useFinanceEntries();
  const entries = financeEntries.data ?? [];

  const takenByCategory = useMemo(() => {
    const map = new Map<string, CategoryMeasurement>();
    measurements.data?.forEach((row) => map.set(row.categoryId, row));
    return map;
  }, [measurements.data]);

  const [sharing, setSharing] = useState<{
    category: Category;
    measurement: CategoryMeasurement;
  } | null>(null);

  const offered = useMemo(
    () => categoriesForGender(categories.data ?? [], customer.data?.gender),
    [categories.data, customer.data?.gender],
  );

  const whatsapp = customer.data?.whatsappE164 ?? customer.data?.phoneE164;
  const error = customer.isError ? repositoryErrorCopy[toRepositoryError(customer.error).code] : null;

  function openWhatsApp() {
    const url = whatsappUrl(whatsapp, `Hello ${customer.data?.fullName.split(' ')[0] ?? ''}!`);
    if (url) openExternalUrl(url);
  }

  function measure(categoryId: string) {
    setChooserOpen(false);
    navigate(`/customers/${id}/measurements/new?category=${categoryId}`);
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen
        contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}
        bottomPadding={spacing.xxl + layout.tabBarHeight}
      >
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            aria-label="Back to customers"
            onClick={() => goBack(navigate, '/customers')}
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
              ← Customers
            </AppText>
          </button>
          <button
            type="button"
            aria-label={`Edit ${customer.data?.fullName ?? 'customer'}`}
            onClick={() => navigate(`/customers/${id}/edit`)}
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
              Edit
            </AppText>
          </button>
        </div>

        {customer.isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg, alignItems: 'center', paddingTop: spacing.xl }}>
            <Skeleton width={96} height={96} round={radius.full} />
            <SkeletonText lines={2} />
          </div>
        ) : error || !customer.data ? (
          <EmptyState
            tone="error"
            title="Customer unavailable"
            description={error ?? repositoryErrorCopy.not_found}
            actionLabel="Try again"
            onAction={() => void customer.refetch()}
          />
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
              <Avatar name={customer.data.fullName} uri={customer.data.photoUrl} size="xl" />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                <AppText variant="h1" numberOfLines={2}>
                  {customer.data.fullName}
                </AppText>
                <AppText variant="body" color={colors.inkMuted} tabular>
                  {formatPhoneDisplay(customer.data.phoneE164)}
                </AppText>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: spacing.sm }}>
              <button
                type="button"
                className="dioks-btn"
                aria-label={`WhatsApp ${customer.data.fullName}`}
                onClick={openWhatsApp}
                style={{
                  minHeight: layout.touchTarget,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  borderRadius: radius.md,
                  backgroundColor: colors.whatsappDeep,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <MessageCircleIcon size={17} color={colors.white} />
                <AppText variant="label" weight="semiBold" color={colors.white}>
                  WhatsApp
                </AppText>
              </button>
              <a
                href={`tel:${customer.data.phoneE164}`}
                className="dioks-row-btn"
                aria-label={`Call ${customer.data.fullName}`}
                style={{
                  minHeight: layout.touchTarget,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  borderRadius: radius.md,
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.borderStrong}`,
                  textDecoration: 'none',
                }}
              >
                <PhoneIcon size={16} color={colors.ink} />
                <AppText variant="label" weight="semiBold" color={colors.ink}>
                  Call
                </AppText>
              </a>
              <button
                type="button"
                className="dioks-row-btn"
                aria-label={`New job for ${customer.data.fullName}`}
                onClick={() => navigate(`/customers/${id}/projects/new`)}
                style={{
                  minHeight: layout.touchTarget,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  borderRadius: radius.md,
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.borderStrong}`,
                  cursor: 'pointer',
                }}
              >
                <PlusIcon size={16} color={colors.primary} />
                <AppText variant="label" weight="semiBold" color={colors.ink} numberOfLines={1}>
                  New job
                </AppText>
              </button>
              <button
                type="button"
                className="dioks-btn"
                aria-label={`Measure ${customer.data.fullName}`}
                onClick={() => setChooserOpen(true)}
                style={{
                  minHeight: layout.touchTarget,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  borderRadius: radius.md,
                  backgroundColor: colors.primary,
                  border: 'none',
                  cursor: 'pointer',
                  ...shadows.brandSoft,
                }}
              >
                <ScissorsIcon size={16} color={colors.white} />
                <AppText variant="label" weight="semiBold" color={colors.white}>
                  Measure
                </AppText>
              </button>
            </div>

            {(() => {
              const customerProjects = (projects.data ?? []).filter((p) => p.status !== 'archived');
              const debtorTotal = customerProjects
                .filter((p) => p.status === 'delivered')
                .reduce((sum, p) => sum + projectPaymentSummary(p, entries).balance, 0);
              const totalBalance = customerProjects.reduce(
                (sum, p) => sum + projectPaymentSummary(p, entries).balance,
                0,
              );
              if (totalBalance === 0) return null;
              return (
                <Card
                  accent={debtorTotal > 0 ? 'danger' : 'gold'}
                  onPress={() => setSegment('projects')}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}
                >
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="label" weight="semiBold">
                      {debtorTotal > 0 ? 'Debtor · Delivered with balance' : 'Balance owing on jobs'}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      {debtorTotal > 0
                        ? `Tap to view delivered jobs and record balance payment`
                        : 'Open Jobs tab to record part or balance payment'}
                    </AppText>
                  </div>
                  <AppText
                    variant="label"
                    weight="bold"
                    tabular
                    color={debtorTotal > 0 ? colors.danger : colors.warning}
                  >
                    {formatNaira(debtorTotal > 0 ? debtorTotal : totalBalance)}
                  </AppText>
                </Card>
              );
            })()}

            <SegmentedTabs
              accessibilityLabel="Customer sections"
              value={segment}
              onChange={setSegment}
              options={[
                { value: 'measurements', label: 'Measurements', count: takenByCategory.size },
                { value: 'projects', label: 'Jobs', count: projects.data?.length },
                { value: 'details', label: 'Details' },
              ]}
            />

            {segment === 'measurements' ? (
              categories.isLoading || measurements.isLoading ? (
                <Card>
                  <SkeletonText lines={4} />
                </Card>
              ) : offered.length === 0 ? (
                <EmptyState
                  title="No garments yet"
                  description="The catalogue is empty — add a garment under Settings → Categories."
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                  {offered.map((category) => {
                    const taken = takenByCategory.get(category.id);
                    const fieldCount = taken
                      ? Object.values(taken.data).filter((value) => value !== null && value !== '').length
                      : 0;
                    return (
                      <Card
                        key={category.id}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md, paddingBottom: spacing.md }}
                      >
                        <button
                          type="button"
                          className="dioks-row-btn"
                          aria-label={`${category.name}, ${
                            taken ? `taken ${formatShortDate(taken.updatedAt)}` : 'not taken'
                          }. Open`}
                          onClick={() => measure(category.id)}
                          style={{
                            flex: 1,
                            minWidth: 0,
                            minHeight: layout.touchTarget,
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: spacing.md,
                            background: 'none',
                            border: 'none',
                            borderRadius: radius.sm,
                            padding: spacing.xs,
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <AppText variant="label" numberOfLines={1}>
                              {category.name}
                            </AppText>
                            <AppText variant="caption" color={taken ? colors.primary : colors.inkMuted} numberOfLines={1}>
                              {taken
                                ? `Taken · ${fieldCount} ${fieldCount === 1 ? 'field' : 'fields'} · ${formatShortDate(taken.updatedAt)}`
                                : category.fields.length === 0
                                  ? 'Not taken · no fields yet'
                                  : `Not taken · ${category.fields.length} fields`}
                            </AppText>
                          </div>
                          {!taken ? <ChevronRightIcon size={16} color={colors.inkSubtle} /> : null}
                        </button>
                        {taken ? (
                          <>
                            <button
                              type="button"
                              className="dioks-btn"
                              aria-label={`Share ${category.name} on WhatsApp`}
                              onClick={() => setSharing({ category, measurement: taken })}
                              style={{
                                minHeight: layout.touchTarget - 4,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                paddingLeft: spacing.sm,
                                paddingRight: spacing.sm,
                                borderRadius: radius.sm,
                                backgroundColor: colors.successSoft,
                                border: 'none',
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                            >
                              <ShareIcon size={14} color={colors.whatsappDeep} />
                              <AppText variant="caption" weight="semiBold" color={colors.whatsappDeep}>
                                Share
                              </AppText>
                            </button>
                            <button
                              type="button"
                              aria-label={`Open ${category.name}`}
                              onClick={() => measure(category.id)}
                              style={{
                                minHeight: layout.touchTarget - 4,
                                minWidth: 32,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                            >
                              <ChevronRightIcon size={16} color={colors.inkSubtle} />
                            </button>
                          </>
                        ) : null}
                      </Card>
                    );
                  })}
                </div>
              )
            ) : null}

            {segment === 'projects' ? (
              projects.isLoading ? (
                <Card>
                  <SkeletonText lines={2} />
                </Card>
              ) : (projects.data?.length ?? 0) === 0 ? (
                <EmptyState
                  title="No jobs yet"
                  description="Jobs you create for this customer appear here with their status and delivery date."
                  actionLabel="New job"
                  onAction={() => navigate(`/customers/${id}/projects/new`)}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                  {projects.data?.map((project) => {
                    const pay = projectPaymentSummary(project, entries);
                    const isDebtor = project.status === 'delivered' && pay.balance > 0;
                    const payNote =
                      pay.charged > 0
                        ? pay.balance === 0
                          ? ' · Paid in full'
                          : isDebtor
                            ? ` · Debtor ${formatNaira(pay.balance)}`
                            : ` · Bal ${formatNaira(pay.balance)}`
                        : '';
                    return (
                      <Card
                        key={project.id}
                        accent={isDebtor ? 'danger' : undefined}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
                        onPress={() => navigate(`/projects/${project.id}`)}
                        accessibilityLabel={`${project.name}, due ${formatShortDate(project.expectedDeliveryAt)}`}
                      >
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                          <AppText variant="label" numberOfLines={1}>
                            {project.name}
                          </AppText>
                          <AppText variant="caption" color={isDebtor ? colors.danger : colors.inkMuted}>
                            Due {formatShortDate(project.expectedDeliveryAt)}
                            {payNote}
                          </AppText>
                        </div>
                        <StatusPill status={pillStatus(project)} />
                        <ChevronRightIcon size={16} color={colors.inkSubtle} />
                      </Card>
                    );
                  })}
                </div>
              )
            ) : null}

            {segment === 'details' ? (
              <Card style={{ gap: 0, paddingTop: spacing.xs, paddingBottom: spacing.xs }}>
                {[
                  ['Phone', formatPhoneDisplay(customer.data.phoneE164)],
                  ['WhatsApp', customer.data.whatsappE164 ? formatPhoneDisplay(customer.data.whatsappE164) : 'Same as phone'],
                  ['Email', customer.data.email ?? '—'],
                  ['Birthday', customer.data.birthday ? formatMonthDay(customer.data.birthday) : '—'],
                  ['Anniversary', customer.data.anniversary ? formatMonthDay(customer.data.anniversary) : '—'],
                  ['Notes', customer.data.notes ?? '—'],
                ].map(([label, value], index, all) => (
                  <div
                    key={label}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      paddingTop: spacing.md,
                      paddingBottom: spacing.md,
                      borderBottom: index === all.length - 1 ? 'none' : `1px solid ${colors.hairline}`,
                    }}
                  >
                    <AppText variant="caption" color={colors.inkMuted}>
                      {label}
                    </AppText>
                    <AppText variant="body">{value}</AppText>
                  </div>
                ))}
              </Card>
            ) : null}
          </>
        )}
      </Screen>

      <CategoryChooser
        visible={chooserOpen}
        onClose={() => setChooserOpen(false)}
        categories={categories.data ?? []}
        gender={customer.data?.gender}
        takenCategoryIds={[...takenByCategory.keys()]}
        onSelect={(category) => measure(category.id)}
      />

      <ShareMeasurementsSheet
        visible={sharing !== null}
        onClose={() => setSharing(null)}
        customerName={customer.data?.fullName ?? 'Customer'}
        category={sharing?.category ?? null}
        measurement={sharing?.measurement ?? null}
        defaultPhone={whatsapp ?? ''}
      />
    </div>
  );
}
