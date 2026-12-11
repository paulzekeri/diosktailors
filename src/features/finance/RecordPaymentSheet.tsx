import { useEffect, useMemo, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { PlusIcon, TrashIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError, type FinanceEntry, type Project } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCustomer } from '@/features/customers/queries';
import { PaymentReceiptSheet } from '@/features/finance/PaymentReceiptSheet';
import { useRecordProjectPayment } from '@/features/finance/queries';
import { buildPaymentReceipt, type PaymentReceiptData } from '@/features/finance/receipt';
import { parseCurrencyInput } from '@/features/finance/validation';
import { featureAllowed } from '@/features/plans/entitlements';
import { useBusiness } from '@/features/settings/queries';
import { usePlanKey } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import { formatNaira, formatShortDate, isRealISODate, todayISO } from '@/lib/date';
import type { FieldErrors } from '@/lib/forms';
import { colors, layout, radius, spacing } from '@/theme';

type SettlementChoice = 'balance_paid' | 'additional_payment';

interface PaymentDraft {
  amount: string;
  entryDate: string;
  notes: string;
}

type Props = {
  visible: boolean;
  onClose: () => void;
  project: Project;
  customerName: string;
  customerPhone?: string;
  paidSoFar: number;
  pastPayments?: FinanceEntry[];
  /** `'deliver'` turns the sheet into the Mark Delivered & Settlement flow. */
  mode?: 'payment' | 'deliver';
  /** Called after the job is marked delivered via this sheet. */
  onDelivered?: () => void;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function RecordPaymentSheet({
  visible,
  onClose,
  project,
  customerName,
  customerPhone,
  paidSoFar,
  pastPayments = [],
  mode = 'payment',
  onDelivered,
}: Props) {
  const toast = useToast();
  const { session } = useAuth();
  const planKey = usePlanKey();
  const sysConfig = useSystemConfig();
  const businessQuery = useBusiness();
  const customerQuery = useCustomer(project.customerId);
  const recordPayment = useRecordProjectPayment();

  const canSendReceipts = featureAllowed('payment_receipts', planKey, session?.staffRole, sysConfig.data);

  const [amountCharged, setAmountCharged] = useState('');
  const [choice, setChoice] = useState<SettlementChoice>('balance_paid');
  const [drafts, setDrafts] = useState<PaymentDraft[]>([{ amount: '', entryDate: todayISO(), notes: '' }]);
  const [markDeliveredToo, setMarkDeliveredToo] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptData | null>(null);
  const [closeAfterReceipt, setCloseAfterReceipt] = useState(false);

  const isDeliverFlow = mode === 'deliver';
  const canDeliver = project.status === 'completed';

  const chronologicalPayments = useMemo(
    () =>
      [...pastPayments].sort(
        (a, b) => a.entryDate.localeCompare(b.entryDate) || a.createdAt.localeCompare(b.createdAt),
      ),
    [pastPayments],
  );

  useEffect(() => {
    if (!visible) return;
    const charged = project.amountCharged ?? 0;
    const currentBalance = charged > 0 ? Math.max(0, charged - paidSoFar) : 0;
    setAmountCharged(charged > 0 ? String(charged) : '');
    setChoice(currentBalance > 0 ? 'balance_paid' : 'additional_payment');
    setDrafts([
      {
        amount: currentBalance > 0 ? String(currentBalance) : '',
        entryDate: todayISO(),
        notes: '',
      },
    ]);
    setMarkDeliveredToo(isDeliverFlow);
    setErrors({});
    setActiveReceipt(null);
    setCloseAfterReceipt(false);
  }, [visible, project.id, project.amountCharged, paidSoFar, isDeliverFlow]);

  const parsedCharged = parseCurrencyInput(amountCharged);
  const validChargedInput =
    amountCharged.trim() === ''
      ? undefined
      : parsedCharged !== null && !Number.isNaN(parsedCharged) && parsedCharged >= 0
        ? parsedCharged
        : undefined;
  const effectiveCharged = validChargedInput !== undefined ? validChargedInput : (project.amountCharged ?? 0);
  const currentBalance = Math.max(0, effectiveCharged - paidSoFar);

  const effectivePayTotal = drafts.reduce((sum, item) => {
    const n = parseCurrencyInput(item.amount);
    return sum + (n !== null && !Number.isNaN(n) && n > 0 ? n : 0);
  }, 0);

  const remainingAfter = Math.max(0, effectiveCharged - paidSoFar - effectivePayTotal);
  const willDeliver = isDeliverFlow || (canDeliver && markDeliveredToo);

  function selectChoice(next: SettlementChoice) {
    setChoice(next);
    setErrors({});
    if (next === 'balance_paid') {
      setDrafts([
        {
          amount: currentBalance > 0 ? String(currentBalance) : '',
          entryDate: todayISO(),
          notes: '',
        },
      ]);
    } else {
      setDrafts([
        {
          amount: '',
          entryDate: todayISO(),
          notes: '',
        },
      ]);
    }
  }

  function updateDraft(index: number, patch: Partial<PaymentDraft>) {
    setDrafts((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
    setErrors((prev) => ({
      ...prev,
      [`draft_${index}_amount`]: undefined,
      [`draft_${index}_date`]: undefined,
      [`draft_${index}_notes`]: undefined,
      general: undefined,
    }));
  }

  function addDraftRow() {
    setChoice('additional_payment');
    setDrafts((prev) => [...prev, { amount: '', entryDate: todayISO(), notes: '' }]);
  }

  function removeDraftRow(index: number) {
    setDrafts((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
    setErrors({});
  }

  function handleSubmit() {
    const nextErrors: FieldErrors = {};

    if (amountCharged.trim() && (parsedCharged === null || Number.isNaN(parsedCharged) || parsedCharged < 0)) {
      nextErrors.amountCharged = 'Enter a valid Naira amount';
    }

    const parsedPayments: Array<{ amount: number; entryDate: string; notes?: string }> = [];
    const today = todayISO();

    drafts.forEach((draft, idx) => {
      const rawAmount = draft.amount.trim();
      const amt = parseCurrencyInput(rawAmount);
      const hasNotes = draft.notes.trim().length > 0;

      if (rawAmount === '') {
        if (hasNotes) {
          nextErrors[`draft_${idx}_amount`] = 'Enter an amount for this payment';
        }
        return;
      }

      if (amt === null || Number.isNaN(amt) || amt < 0) {
        nextErrors[`draft_${idx}_amount`] = 'Enter a valid Naira amount';
        return;
      }

      if (amt === 0) {
        if (!willDeliver && choice === 'balance_paid') {
          nextErrors[`draft_${idx}_amount`] = 'Enter an amount greater than ₦0';
        }
        return;
      }

      const dateVal = draft.entryDate.trim();
      if (!dateVal || !ISO_DATE.test(dateVal) || !isRealISODate(dateVal)) {
        nextErrors[`draft_${idx}_date`] = 'Use a valid YYYY-MM-DD date';
      } else if (dateVal > today) {
        nextErrors[`draft_${idx}_date`] = 'Payment date cannot be in the future';
      }

      if (draft.notes.trim().length > 200) {
        nextErrors[`draft_${idx}_notes`] = 'Keep notes under 200 characters';
      }

      parsedPayments.push({
        amount: amt,
        entryDate: dateVal || today,
        notes: draft.notes.trim() || undefined,
      });
    });

    const totalNewPaid = parsedPayments.reduce((sum, p) => sum + p.amount, 0);

    if (effectiveCharged > 0 && paidSoFar + totalNewPaid > effectiveCharged) {
      nextErrors.general = 'Total payments exceed the amount charged — raise Amount charged above if extra work was added.';
    }

    const priceChanged = validChargedInput !== undefined && validChargedInput !== (project.amountCharged ?? 0);
    if (!willDeliver && totalNewPaid === 0 && !priceChanged) {
      nextErrors.general = 'Enter a payment received or update the amount charged.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    recordPayment.mutate(
      {
        projectId: project.id,
        amount: parsedPayments[0]?.amount ?? 0,
        entryDate: parsedPayments[0]?.entryDate ?? today,
        amountCharged: validChargedInput,
        notes: parsedPayments[0]?.notes,
        payments: parsedPayments.length > 0 ? parsedPayments : undefined,
        markDelivered: willDeliver,
      },
      {
        onSuccess: (result) => {
          if (willDeliver) {
            const msg =
              remainingAfter > 0
                ? `${project.name} marked delivered · ${formatNaira(remainingAfter)} added to debtors`
                : `${project.name} marked delivered · Paid in full`;
            toast.show({ message: msg, tone: 'success' });
            onDelivered?.();
          } else if (totalNewPaid > 0) {
            const msg =
              remainingAfter === 0 && effectiveCharged > 0
                ? `Recorded ${formatNaira(totalNewPaid)} · ${project.name} paid in full`
                : `Recorded ${formatNaira(totalNewPaid)} · ${formatNaira(remainingAfter)} balance left`;
            toast.show({ message: msg, tone: 'success' });
          } else {
            toast.show({ message: `Updated price for ${project.name}`, tone: 'success' });
          }

          if (canSendReceipts && totalNewPaid > 0) {
            const lastPayment = parsedPayments[parsedPayments.length - 1];
            const combinedNotes = parsedPayments
              .map((p) => p.notes)
              .filter(Boolean)
              .join(' · ');
            const receipt = buildPaymentReceipt({
              business: businessQuery.data,
              customer: customerQuery.data,
              customerName,
              customerPhone,
              project: result.project,
              paymentAmount: totalNewPaid,
              paymentDate: lastPayment?.entryDate ?? today,
              paymentNotes: combinedNotes || undefined,
              paymentIndex: pastPayments.length + 1,
              totalPaidAfterThis: paidSoFar + totalNewPaid,
              receiptId: result.entry?.id,
            });
            setCloseAfterReceipt(true);
            setActiveReceipt(receipt);
            return;
          }

          onClose();
        },
        onError: (caught) => {
          toast.show({ message: repositoryErrorCopy[toRepositoryError(caught).code], tone: 'danger' });
        },
      },
    );
  }

  const submitLabel = (() => {
    if (willDeliver) {
      if (effectivePayTotal > 0 && remainingAfter === 0 && effectiveCharged > 0) {
        return `Mark delivered · Balance paid (${formatNaira(effectivePayTotal)})`;
      }
      if (effectivePayTotal > 0 && remainingAfter > 0) {
        return `Mark delivered · Log ${formatNaira(effectivePayTotal)} (${formatNaira(remainingAfter)} debtor)`;
      }
      if (remainingAfter > 0) {
        return `Mark delivered · Keep ${formatNaira(remainingAfter)} on debtors`;
      }
      return 'Mark delivered';
    }
    if (effectivePayTotal > 0) {
      return `Record ${formatNaira(effectivePayTotal)}`;
    }
    return 'Save job price';
  })();

  function openPastPaymentReceipt(entry: FinanceEntry, index: number) {
    const paidUpToHere = chronologicalPayments
      .slice(0, index + 1)
      .reduce((sum, item) => sum + item.amount, 0);
    const receipt = buildPaymentReceipt({
      business: businessQuery.data,
      customer: customerQuery.data,
      customerName,
      customerPhone,
      project,
      paymentAmount: entry.amount,
      paymentDate: entry.entryDate,
      paymentNotes: entry.notes,
      paymentIndex: index + 1,
      totalPaidAfterThis: paidUpToHere,
      receiptId: entry.id,
    });
    setCloseAfterReceipt(false);
    setActiveReceipt(receipt);
  }

  return (
    <>
      <Sheet
        visible={visible && activeReceipt === null}
        onClose={onClose}
        title={isDeliverFlow ? 'Mark delivered & settle' : 'Job payment & balance'}
        subtitle={`${project.name} · ${customerName}`}
        footer={
          <Button
            label={submitLabel}
            loading={recordPayment.isPending}
            onPress={handleSubmit}
          />
        }
      >
      {/* 3-column summary */}
      <div
        style={{
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceMuted,
          border: `1px solid ${colors.hairline}`,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: spacing.sm,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <AppText variant="caption" color={colors.inkMuted}>
            Charged
          </AppText>
          <AppText variant="label" weight="bold" tabular>
            {effectiveCharged > 0 ? formatNaira(effectiveCharged) : '—'}
          </AppText>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <AppText variant="caption" color={colors.inkMuted}>
            Paid so far
          </AppText>
          <AppText variant="label" weight="bold" tabular color={colors.primary}>
            {formatNaira(paidSoFar)}
          </AppText>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <AppText variant="caption" color={colors.inkMuted}>
            {willDeliver && remainingAfter > 0 ? 'Debtor balance' : 'After this'}
          </AppText>
          <AppText
            variant="label"
            weight="bold"
            tabular
            color={
              effectiveCharged === 0
                ? colors.inkMuted
                : remainingAfter === 0
                  ? colors.success
                  : willDeliver || project.status === 'delivered'
                    ? colors.danger
                    : colors.warning
            }
          >
            {effectiveCharged > 0 ? (remainingAfter === 0 ? 'Paid in full' : formatNaira(remainingAfter)) : '—'}
          </AppText>
        </div>
      </div>

      {/* Existing part payments history */}
      {chronologicalPayments.length > 0 ? (
        <div
          style={{
            padding: spacing.sm + 2,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            border: `1px solid ${colors.hairline}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <AppText variant="caption" weight="semiBold" color={colors.inkMuted}>
            Payments recorded so far ({chronologicalPayments.length})
          </AppText>
          {chronologicalPayments.map((entry, idx) => (
            <div
              key={entry.id}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.sm,
              }}
            >
              <AppText variant="caption" color={colors.inkMuted} numberOfLines={1} style={{ flex: 1 }}>
                {formatShortDate(entry.entryDate)} · {entry.title.split(' · ')[0]}
                {entry.notes ? ` · ${entry.notes}` : ''}
              </AppText>
              <AppText variant="caption" weight="semiBold" tabular color={colors.ink}>
                {formatNaira(entry.amount)}
              </AppText>
              {canSendReceipts ? (
                <button
                  type="button"
                  onClick={() => openPastPaymentReceipt(entry, idx)}
                  style={{
                    minHeight: 30,
                    paddingLeft: spacing.sm,
                    paddingRight: spacing.sm,
                    borderRadius: radius.sm,
                    border: `1px solid ${colors.primarySoft}`,
                    backgroundColor: colors.primaryTint,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <AppText variant="caption" weight="semiBold" color={colors.primaryDeep}>
                    Receipt
                  </AppText>
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      <TextField
        label="Amount charged (₦)"
        value={amountCharged}
        onChangeText={(text) => {
          setAmountCharged(text);
          if (errors.amountCharged || errors.general) {
            setErrors((prev) => ({ ...prev, amountCharged: undefined, general: undefined }));
          }
        }}
        placeholder="e.g. 85000"
        keyboardType="numeric"
        helper="Total agreed tailoring fee (raise this if extra work was added)"
        error={errors.amountCharged}
      />

      {/* Settlement choice: Balance paid vs Additional payment */}
      {currentBalance > 0 || isDeliverFlow ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <AppText variant="caption" weight="semiBold" color={colors.inkMuted}>
            {isDeliverFlow ? 'How is the customer settling on delivery?' : 'Payment option'}
          </AppText>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.xs }}>
            <button
              type="button"
              onClick={() => selectChoice('balance_paid')}
              style={{
                minHeight: 54,
                padding: `${spacing.xs}px ${spacing.sm}px`,
                borderRadius: radius.md,
                border: `1.5px solid ${choice === 'balance_paid' ? colors.primary : colors.border}`,
                backgroundColor: choice === 'balance_paid' ? colors.primaryTint : colors.surface,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'center',
                gap: 2,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <AppText
                variant="caption"
                weight="bold"
                color={choice === 'balance_paid' ? colors.primaryDeep : colors.ink}
              >
                Balance paid
              </AppText>
              <AppText variant="caption" tabular color={colors.inkMuted}>
                {currentBalance > 0 ? `Pay full ${formatNaira(currentBalance)}` : 'Already paid in full'}
              </AppText>
            </button>

            <button
              type="button"
              onClick={() => selectChoice('additional_payment')}
              style={{
                minHeight: 54,
                padding: `${spacing.xs}px ${spacing.sm}px`,
                borderRadius: radius.md,
                border: `1.5px solid ${choice === 'additional_payment' ? colors.primary : colors.border}`,
                backgroundColor: choice === 'additional_payment' ? colors.primaryTint : colors.surface,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'center',
                gap: 2,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <AppText
                variant="caption"
                weight="bold"
                color={choice === 'additional_payment' ? colors.primaryDeep : colors.ink}
              >
                Additional payment
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {willDeliver ? 'Keep unpaid on debtors' : 'Log part payment(s)'}
              </AppText>
            </button>
          </div>
        </div>
      ) : null}

      {/* Payment rows (supports 1 or multiple part payments) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        {drafts.map((draft, index) => (
          <div
            key={index}
            style={{
              padding: drafts.length > 1 ? spacing.sm + 2 : 0,
              borderRadius: drafts.length > 1 ? radius.md : 0,
              border: drafts.length > 1 ? `1px solid ${colors.border}` : 'none',
              backgroundColor: drafts.length > 1 ? colors.surface : 'transparent',
              display: 'flex',
              flexDirection: 'column',
              gap: spacing.sm,
            }}
          >
            {drafts.length > 1 ? (
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <AppText variant="caption" weight="semiBold" color={colors.ink}>
                  Payment {index + 1}
                </AppText>
                <button
                  type="button"
                  onClick={() => removeDraftRow(index)}
                  style={{
                    minHeight: 34,
                    paddingLeft: spacing.sm,
                    paddingRight: spacing.sm,
                    borderRadius: radius.sm,
                    border: 'none',
                    backgroundColor: colors.dangerSoft,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <TrashIcon size={13} color={colors.danger} />
                  <AppText variant="caption" weight="semiBold" color={colors.danger}>
                    Remove
                  </AppText>
                </button>
              </div>
            ) : null}

            <TextField
              label={
                drafts.length > 1
                  ? 'Amount (₦)'
                  : choice === 'balance_paid' && currentBalance > 0
                    ? 'Balance received now (₦)'
                    : 'Additional payment received now (₦)'
              }
              value={draft.amount}
              onChangeText={(text) => updateDraft(index, { amount: text })}
              placeholder={willDeliver ? 'e.g. 20000 or leave 0 if paying later' : 'e.g. 25000'}
              keyboardType="numeric"
              error={errors[`draft_${index}_amount`]}
            />

            {index === 0 && choice === 'additional_payment' && currentBalance > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                {willDeliver ? (
                  <button
                    type="button"
                    onClick={() => updateDraft(0, { amount: '0' })}
                    style={{
                      minHeight: 36,
                      padding: `4px ${spacing.sm + 2}px`,
                      borderRadius: radius.sm,
                      border: `1px solid ${draft.amount === '0' ? colors.danger : colors.border}`,
                      backgroundColor: draft.amount === '0' ? colors.dangerSoft : colors.surface,
                      cursor: 'pointer',
                    }}
                  >
                    <AppText
                      variant="caption"
                      weight="semiBold"
                      color={draft.amount === '0' ? colors.danger : colors.ink}
                    >
                      ₦0 (Pay later · Debtor)
                    </AppText>
                  </button>
                ) : null}
                {currentBalance >= 2000 ? (
                  <button
                    type="button"
                    onClick={() => updateDraft(0, { amount: String(Math.round(currentBalance / 2)) })}
                    style={{
                      minHeight: 36,
                      padding: `4px ${spacing.sm + 2}px`,
                      borderRadius: radius.sm,
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.surface,
                      cursor: 'pointer',
                    }}
                  >
                    <AppText variant="caption" weight="medium" color={colors.ink}>
                      Half ({formatNaira(Math.round(currentBalance / 2))})
                    </AppText>
                  </button>
                ) : null}
              </div>
            ) : null}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.sm }}>
              <TextField
                label="Payment date"
                value={draft.entryDate}
                onChangeText={(text) => updateDraft(index, { entryDate: text })}
                placeholder="YYYY-MM-DD"
                maxLength={10}
                error={errors[`draft_${index}_date`]}
              />
              <TextField
                label="Note (optional)"
                value={draft.notes}
                onChangeText={(text) => updateDraft(index, { notes: text })}
                placeholder="Transfer, POS, cash"
                error={errors[`draft_${index}_notes`]}
              />
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addDraftRow}
          style={{
            minHeight: layout.touchTarget,
            alignSelf: 'flex-start',
            paddingLeft: spacing.md,
            paddingRight: spacing.md,
            borderRadius: radius.md,
            border: `1px dashed ${colors.primary}`,
            backgroundColor: colors.primaryTint,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            cursor: 'pointer',
          }}
        >
          <PlusIcon size={15} color={colors.primaryDeep} />
          <AppText variant="caption" weight="semiBold" color={colors.primaryDeep}>
            Add another part payment
          </AppText>
        </button>
      </div>

      {/* Optional Mark Delivered toggle when settling a completed job from Income Tracker or Project Detail */}
      {!isDeliverFlow && canDeliver ? (
        <button
          type="button"
          role="switch"
          aria-checked={markDeliveredToo}
          onClick={() => setMarkDeliveredToo((prev) => !prev)}
          style={{
            width: '100%',
            minHeight: 54,
            padding: `${spacing.sm}px ${spacing.md}px`,
            borderRadius: radius.md,
            border: `1.5px solid ${markDeliveredToo ? colors.primary : colors.border}`,
            backgroundColor: markDeliveredToo ? colors.primaryTint : colors.surfaceMuted,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <AppText variant="caption" weight="bold" color={markDeliveredToo ? colors.primaryDeep : colors.ink}>
              Also mark this job as Delivered
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {remainingAfter > 0
                ? `${formatNaira(remainingAfter)} remaining will keep ${customerName} on your Debtors list`
                : 'Handed over to customer'}
            </AppText>
          </div>
          <AppText variant="caption" weight="bold" color={markDeliveredToo ? colors.primaryDeep : colors.inkMuted}>
            {markDeliveredToo ? 'Yes' : 'No'}
          </AppText>
        </button>
      ) : null}

      {willDeliver && remainingAfter > 0 ? (
        <div
          style={{
            padding: spacing.sm + 2,
            borderRadius: radius.md,
            backgroundColor: colors.dangerSoft,
            border: `1px solid ${colors.danger}`,
          }}
        >
          <AppText variant="caption" weight="semiBold" color={colors.danger}>
            {customerName} will be marked Delivered with {formatNaira(remainingAfter)} unpaid — added to your Debtors list.
          </AppText>
        </div>
      ) : null}

      {!canSendReceipts && session?.staffRole !== 'tailor' ? (
        <div
          style={{
            padding: spacing.sm + 2,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceMuted,
            border: `1px solid ${colors.hairline}`,
          }}
        >
          <AppText variant="caption" color={colors.inkMuted}>
            WhatsApp payment receipts for advance &amp; full payments unlock on the Premium plan.
          </AppText>
        </div>
      ) : null}

      {errors.general ? (
        <AppText variant="caption" color={colors.danger}>
          {errors.general}
        </AppText>
      ) : null}
      </Sheet>

      <PaymentReceiptSheet
        visible={visible && activeReceipt !== null}
        receipt={activeReceipt}
        onClose={() => {
          setActiveReceipt(null);
          if (closeAfterReceipt) {
            setCloseAfterReceipt(false);
            onClose();
          }
        }}
      />
    </>
  );
}
