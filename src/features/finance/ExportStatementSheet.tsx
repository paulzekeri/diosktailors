import { useEffect, useMemo, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { DownloadIcon } from '@/components/ui/icons';
import type { BusinessProfile, Customer, FinanceEntry, Project } from '@/data';
import { downloadStatementPdf } from '@/features/finance/pdfStatement';
import {
  buildStatementPresetRange,
  formatStatementPeriodLabel,
  isValidStatementRange,
  summarizeDateRangeFinance,
  type StatementFilter,
  type StatementPreset,
} from '@/features/finance/statement';
import type { ProjectReceivable } from '@/features/finance/summary';
import { formatNaira } from '@/lib/date';
import { colors, fontFamily, fontWeights, layout, radius, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  entries: ReadonlyArray<FinanceEntry>;
  projects: ReadonlyArray<Project>;
  customers: ReadonlyArray<Customer>;
  receivables: ReadonlyArray<ProjectReceivable>;
  business?: BusinessProfile | null;
  activeMonthKey: string;
  showAllTime: boolean;
  defaultFilter?: StatementFilter;
};

const PRESET_OPTIONS: ReadonlyArray<{ key: Exclude<StatementPreset, 'selected_month'>; label: string }> = [
  { key: 'this_month', label: 'This month' },
  { key: 'last_month', label: 'Last month' },
  { key: 'last_30_days', label: 'Last 30 days' },
  { key: 'all_time', label: 'All time' },
];

export function ExportStatementSheet({
  visible,
  onClose,
  entries,
  projects,
  customers,
  receivables,
  business,
  activeMonthKey,
  showAllTime,
  defaultFilter = 'all',
}: Props) {
  const toast = useToast();

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filter, setFilter] = useState<StatementFilter>(defaultFilter);
  const [includeReceivables, setIncludeReceivables] = useState(true);
  const [activePreset, setActivePreset] = useState<StatementPreset | 'custom'>('selected_month');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const initialPreset: StatementPreset = showAllTime ? 'all_time' : 'selected_month';
    const range = buildStatementPresetRange(initialPreset, entries, activeMonthKey);
    setFromDate(range.fromDate);
    setToDate(range.toDate);
    setFilter(defaultFilter);
    setIncludeReceivables(receivables.length > 0);
    setActivePreset(initialPreset);
    setDownloading(false);
  }, [visible, showAllTime, activeMonthKey, defaultFilter, entries, receivables.length]);

  const validRange = useMemo(() => isValidStatementRange(fromDate, toDate), [fromDate, toDate]);

  const summary = useMemo(
    () =>
      summarizeDateRangeFinance(entries, {
        fromDate,
        toDate,
        filter,
      }),
    [entries, fromDate, toDate, filter],
  );

  function applyPreset(preset: Exclude<StatementPreset, 'selected_month'>) {
    const range = buildStatementPresetRange(preset, entries, activeMonthKey);
    setFromDate(range.fromDate);
    setToDate(range.toDate);
    setActivePreset(preset);
  }

  function handleExport() {
    if (!validRange || summary.entryCount === 0) return;
    setDownloading(true);
    try {
      const filename = downloadStatementPdf({
        summary,
        business,
        customers,
        projects,
        receivables,
        includeReceivables: includeReceivables && receivables.length > 0,
      });
      toast.show({
        message: `Statement saved as ${filename}`,
        tone: 'success',
      });
      onClose();
    } catch {
      toast.show({
        message: 'Could not build the PDF statement. Please try again.',
        tone: 'danger',
      });
    } finally {
      setDownloading(false);
    }
  }

  const netPrefix = summary.netProfit > 0 ? '+' : summary.netProfit < 0 ? '-' : '';
  const netAbs = Math.abs(summary.netProfit);
  const netColor =
    summary.verdict === 'profit' ? colors.primary : summary.verdict === 'loss' ? colors.danger : colors.ink;

  const canExport = validRange && summary.entryCount > 0 && !downloading;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      dismissable={!downloading}
      title="Export PDF statement"
      subtitle="Select any date range to download your income, expenses, and profit summary."
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <Button
            label={downloading ? 'Generating PDF…' : 'Download PDF statement'}
            icon={<DownloadIcon size={16} color={colors.white} />}
            loading={downloading}
            disabled={!canExport}
            onPress={handleExport}
          />
          <Button label="Cancel" variant="ghost" disabled={downloading} onPress={onClose} />
        </div>
      }
    >
      {/* Quick date range presets */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="caption" color={colors.inkMuted}>
          Quick range
        </AppText>
        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {PRESET_OPTIONS.map((preset) => {
            const selected = activePreset === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => applyPreset(preset.key)}
                style={{
                  minHeight: 38,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.md,
                  border: `1.5px solid ${selected ? colors.primary : colors.border}`,
                  backgroundColor: selected ? colors.primaryTint : colors.surface,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <AppText
                  variant="caption"
                  weight={selected ? 'semiBold' : 'medium'}
                  color={selected ? colors.primaryDeep : colors.ink}
                >
                  {preset.label}
                </AppText>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom start & end date pickers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: spacing.sm }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <AppText variant="caption" weight="medium" color={colors.inkMuted}>
            From date
          </AppText>
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(event) => {
              setFromDate(event.target.value);
              setActivePreset('custom');
            }}
            style={{
              width: '100%',
              minHeight: layout.inputHeight,
              paddingLeft: spacing.md,
              paddingRight: spacing.sm,
              borderRadius: radius.sm,
              border: `1px solid ${!validRange && fromDate && toDate ? colors.danger : colors.borderStrong}`,
              backgroundColor: colors.surfaceWell,
              color: colors.ink,
              fontFamily: fontFamily.regular,
              fontWeight: fontWeights.regular,
              fontSize: 15,
              fontVariantNumeric: 'tabular-nums',
            }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <AppText variant="caption" weight="medium" color={colors.inkMuted}>
            To date
          </AppText>
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => {
              setToDate(event.target.value);
              setActivePreset('custom');
            }}
            style={{
              width: '100%',
              minHeight: layout.inputHeight,
              paddingLeft: spacing.md,
              paddingRight: spacing.sm,
              borderRadius: radius.sm,
              border: `1px solid ${!validRange && fromDate && toDate ? colors.danger : colors.borderStrong}`,
              backgroundColor: colors.surfaceWell,
              color: colors.ink,
              fontFamily: fontFamily.regular,
              fontWeight: fontWeights.regular,
              fontSize: 15,
              fontVariantNumeric: 'tabular-nums',
            }}
          />
        </label>
      </div>

      {!validRange && fromDate && toDate ? (
        <AppText variant="caption" color={colors.danger} aria-live="polite">
          Start date must be on or before end date.
        </AppText>
      ) : null}

      {/* Statement scope filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="caption" color={colors.inkMuted}>
          Include in statement
        </AppText>
        <SegmentedTabs<StatementFilter>
          accessibilityLabel="Statement entries filter"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All entries' },
            { value: 'income', label: 'Income' },
            { value: 'expenses', label: 'Expenses' },
          ]}
        />
      </div>

      {receivables.length > 0 ? (
        <Checkbox
          checked={includeReceivables}
          onChange={setIncludeReceivables}
          label={`Include unpaid customer balances (${receivables.length} ${receivables.length === 1 ? 'job' : 'jobs'})`}
        />
      ) : null}

      {/* Live statement preview summary */}
      <div
        style={{
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceMuted,
          border: `1px solid ${colors.hairline}`,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.sm,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <AppText variant="caption" weight="semiBold" color={colors.ink}>
            {validRange ? formatStatementPeriodLabel(fromDate, toDate) : 'Invalid date range'}
          </AppText>
          <AppText variant="caption" color={colors.inkMuted} tabular>
            {validRange ? `${summary.entryCount} ${summary.entryCount === 1 ? 'entry' : 'entries'}` : '—'}
          </AppText>
        </div>

        {validRange && summary.entryCount > 0 ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: spacing.sm,
              paddingTop: spacing.xs,
              borderTop: `1px solid ${colors.hairline}`,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <AppText variant="caption" color={colors.inkMuted}>
                Money in
              </AppText>
              <AppText variant="label" weight="bold" tabular color={colors.primary} numberOfLines={1}>
                {formatNaira(summary.totalIncome)}
              </AppText>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <AppText variant="caption" color={colors.inkMuted}>
                Money out
              </AppText>
              <AppText variant="label" weight="bold" tabular color={colors.danger} numberOfLines={1}>
                {formatNaira(summary.totalExpenses)}
              </AppText>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <AppText variant="caption" color={colors.inkMuted}>
                {summary.verdict === 'profit' ? 'Net profit' : summary.verdict === 'loss' ? 'Net loss' : 'Net'}
              </AppText>
              <AppText variant="label" weight="bold" tabular color={netColor} numberOfLines={1}>
                {netPrefix}
                {formatNaira(netAbs)}
              </AppText>
            </div>
          </div>
        ) : validRange ? (
          <AppText variant="caption" color={colors.inkMuted}>
            No transactions recorded in this date range. Widen the dates or switch filter to export.
          </AppText>
        ) : null}
      </div>
    </Sheet>
  );
}
