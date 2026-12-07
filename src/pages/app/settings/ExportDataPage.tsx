import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { SettingsSection } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useCustomers } from '@/features/customers/queries';
import { useProjects } from '@/features/projects/queries';
import { useBusiness } from '@/features/settings/queries';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

type Scope = 'all' | 'customer';
type Format = 'csv' | 'json';
type Phase = 'idle' | 'preparing' | 'ready';

const SCOPES: ReadonlyArray<{ value: Scope; label: string }> = [
  { value: 'all', label: 'Everything' },
  { value: 'customer', label: 'One customer' },
];

const FORMATS: ReadonlyArray<{ value: Format; label: string }> = [
  { value: 'csv', label: 'CSV' },
  { value: 'json', label: 'JSON' },
];

export function ExportDataPage() {
  const navigate = useNavigate();

  const business = useBusiness();
  const customers = useCustomers('');
  const projects = useProjects('all');

  const [scope, setScope] = useState<Scope>('all');
  const [customerId, setCustomerId] = useState<string | undefined>(undefined);
  const [format, setFormat] = useState<Format>('csv');
  const [phase, setPhase] = useState<Phase>('idle');
  const [picker, setPicker] = useState(false);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const email = business.data?.email;
  const selectedCustomer = customers.data?.find((customer) => customer.id === customerId);
  const customerCount = customers.data?.length ?? 0;
  const projectCount = projects.data?.length ?? 0;
  const ready = phase === 'ready';

  const summary =
    scope === 'all'
      ? `${customerCount} customers · ${projectCount} projects`
      : selectedCustomer
        ? `${selectedCustomer.fullName} · measurements, projects and details`
        : 'Choose a customer';

  function prepare() {
    if (!email) return;
    setPhase('preparing');
    timer.current = setTimeout(() => setPhase('ready'), 900);
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
          <AppText variant="h1">Export my data</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Your records belong to you. We prepare a file link and email it to you.
          </AppText>
        </div>

        {business.isLoading ? (
          <SkeletonList rows={2} />
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <AppText variant="micro" color={colors.inkSubtle}>
                What to include
              </AppText>
              <SegmentedTabs
                accessibilityLabel="Export scope"
                value={scope}
                onChange={(next) => {
                  setScope(next);
                  setPhase('idle');
                }}
                options={SCOPES}
              />
            </div>

            {scope === 'customer' ? (
              <SettingsSection
                rows={[
                  {
                    key: 'customer',
                    label: selectedCustomer?.fullName ?? 'Choose a customer',
                    value: selectedCustomer ? 'Change' : undefined,
                    onPress: () => setPicker(true),
                  },
                ]}
              />
            ) : null}

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <AppText variant="micro" color={colors.inkSubtle}>
                Format
              </AppText>
              <SegmentedTabs
                accessibilityLabel="Export format"
                value={format}
                onChange={(next) => {
                  setFormat(next);
                  setPhase('idle');
                }}
                options={FORMATS}
              />
              <AppText variant="caption" color={colors.inkSubtle}>
                {format === 'csv'
                  ? 'CSV opens in Excel and Google Sheets — one row per customer and per job.'
                  : 'JSON keeps every field and version, for moving to another system.'}
              </AppText>
            </div>

            <Card tone="muted" style={{ gap: spacing.xs }}>
              <AppText variant="micro" color={colors.inkSubtle}>
                This export
              </AppText>
              <AppText variant="body">{summary}</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Delivered to {email ?? 'no email on file'} · link stays valid for 24 hours
              </AppText>
            </Card>

            {!email ? (
              <Card style={{ gap: spacing.xs }}>
                <AppText variant="label">Add an email first</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  The export link is emailed. Add an address to your business profile, then come back.
                </AppText>
                <div style={{ alignItems: 'flex-start', paddingTop: spacing.sm }}>
                  <Button
                    label="Open business profile"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => navigate('/settings/business')}
                  />
                </div>
              </Card>
            ) : ready ? (
              <Card tone="brand" style={{ gap: spacing.xs }}>
                <AppText variant="micro" color={colors.primary}>
                  Ready
                </AppText>
                <AppText variant="h3">{`Sent to ${email}`}</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {summary} · {format.toUpperCase()} · expires in 24 hours. Check spam if it has not arrived in a
                  few minutes.
                </AppText>
                <div style={{ alignItems: 'flex-start', paddingTop: spacing.sm }}>
                  <Button
                    label="Prepare another export"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => setPhase('idle')}
                  />
                </div>
              </Card>
            ) : (
              <Button
                label={phase === 'preparing' ? 'Preparing your export…' : 'Email me the link'}
                onPress={prepare}
                loading={phase === 'preparing'}
                disabled={scope === 'customer' && !selectedCustomer}
              />
            )}

            <AppText variant="caption" color={colors.inkSubtle}>
              Preview build: the export request is simulated locally.
            </AppText>
          </>
        )}
      </Screen>

      <Sheet
        visible={picker}
        onClose={() => setPicker(false)}
        title="Choose a customer"
        subtitle="Their measurements, jobs and details are included."
        footer={
          <button
            type="button"
            aria-label="Close"
            onClick={() => setPicker(false)}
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
              Close
            </AppText>
          </button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          {(customers.data ?? []).map((customer) => {
            const active = customer.id === customerId;
            return (
              <button
                key={customer.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={customer.fullName}
                onClick={() => {
                  setCustomerId(customer.id);
                  setPhase('idle');
                  setPicker(false);
                }}
                style={{
                  minHeight: layout.touchTarget,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.sm,
                  backgroundColor: active ? colors.primaryTint : colors.surfaceMuted,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <AppText variant="body" weight={active ? 'semiBold' : 'regular'}>
                  {customer.fullName}
                </AppText>
                {active ? (
                  <AppText variant="caption" weight="semiBold" color={colors.primary}>
                    Selected
                  </AppText>
                ) : null}
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}
