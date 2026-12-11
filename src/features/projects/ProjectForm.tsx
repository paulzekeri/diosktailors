import { useState, type ReactNode } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { Wash } from '@/components/ui/Wash';
import { PlusIcon, TrashIcon } from '@/components/ui/icons';
import { useAuth } from '@/features/auth/AuthProvider';
import { parseCurrencyInput } from '@/features/finance/validation';
import { featureAllowed } from '@/features/plans/entitlements';
import {
  EMPTY_PROJECT_FORM,
  validateProjectForm,
  type ProjectFormValues,
  type ProjectPaymentDraft,
  type ValidProjectForm,
} from '@/features/projects/validation';
import { useStaffMembers } from '@/features/staff/queries';
import { usePlanKey } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import {
  addDaysISO,
  daysUntil,
  dueLabel,
  formatLongDate,
  formatNaira,
  isRealISODate,
  parseISODate,
  todayISO,
} from '@/lib/date';
import type { FieldErrors } from '@/lib/forms';
import { colors, fontFamily, layout, radius, spacing } from '@/theme';

type Props = {
  title: string;
  subtitle: string;
  submitLabel: string;
  initialValues?: ProjectFormValues;
  busy?: boolean;
  /** Shows the initial part-payment/deposit inputs when opening a new job. */
  showDepositField?: boolean;
  /** Optional extra payment card/actions (used on Edit job). */
  paymentSection?: ReactNode;
  /** Measurement link card on create, version summary on edit. */
  aboveFields?: ReactNode;
  onSubmit: (values: ValidProjectForm) => void;
  onClose: () => void;
  /** Rendered after the fields (retire note, links). */
  children?: ReactNode;
};

/**
 * The job form shared by "new job" and "edit job".
 */
export function ProjectForm({
  title,
  subtitle,
  submitLabel,
  initialValues = EMPTY_PROJECT_FORM,
  busy = false,
  showDepositField = true,
  paymentSection,
  aboveFields,
  onSubmit,
  onClose,
  children,
}: Props) {
  const { session } = useAuth();
  const planKey = usePlanKey();
  const sysConfig = useSystemConfig();
  const staffRole = session?.staffRole;
  const isTailorStaff = staffRole === 'tailor';
  const canAssignStaff = featureAllowed('job_assignment', planKey, staffRole, sysConfig.data);
  const staffQuery = useStaffMembers(canAssignStaff);
  const activeStaff = (staffQuery.data ?? []).filter((member) => member.active);

  const [values, setValues] = useState<ProjectFormValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dueShiftedNote, setDueShiftedNote] = useState<string | null>(null);

  function setField<K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key] || errors.partPaymentsTotal) {
      setErrors((previous) => ({ ...previous, [key]: undefined, partPaymentsTotal: undefined }));
    }
  }

  function handleQtyOrUnitChange(nextQtyRaw: string, nextUnitRaw: string) {
    const qtyNum = Number(nextQtyRaw.trim() || '1');
    const unitNum = parseCurrencyInput(nextUnitRaw);
    const shouldSyncTotal =
      !isTailorStaff &&
      Number.isInteger(qtyNum) &&
      qtyNum >= 1 &&
      unitNum !== null &&
      !Number.isNaN(unitNum) &&
      unitNum > 0;

    setValues((previous) => ({
      ...previous,
      quantity: nextQtyRaw,
      unitPrice: nextUnitRaw,
      ...(shouldSyncTotal ? { amountCharged: String(Math.round(qtyNum * unitNum)) } : {}),
    }));
    setErrors((previous) => ({
      ...previous,
      quantity: undefined,
      unitPrice: undefined,
      ...(shouldSyncTotal ? { amountCharged: undefined } : {}),
    }));
  }

  function handleProposedStartChange(nextStart: string) {
    const trimmed = nextStart.trim();
    const shouldAdvanceDue =
      trimmed.length === 10 &&
      isRealISODate(trimmed) &&
      (!values.expectedDeliveryAt || trimmed > values.expectedDeliveryAt);
    const nextDue = shouldAdvanceDue ? addDaysISO(14, parseISODate(trimmed)) : values.expectedDeliveryAt;

    setValues((previous) => ({
      ...previous,
      proposedStartAt: nextStart,
      ...(shouldAdvanceDue ? { expectedDeliveryAt: nextDue } : {}),
    }));

    if (shouldAdvanceDue) {
      setDueShiftedNote(`Due date moved to ${formatLongDate(nextDue)} (2 weeks after start)`);
    } else {
      setDueShiftedNote(null);
    }

    setErrors((previous) => ({
      ...previous,
      proposedStartAt: undefined,
      ...(shouldAdvanceDue ? { expectedDeliveryAt: undefined } : {}),
    }));
  }

  function addPartPaymentRow() {
    const nextRow: ProjectPaymentDraft = {
      amount: '',
      entryDate: values.orderReceivedAt || todayISO(),
      notes: '',
    };
    setValues((previous) => ({
      ...previous,
      partPayments: [...(previous.partPayments ?? []), nextRow],
    }));
    if (errors.partPaymentsTotal) {
      setErrors((previous) => ({ ...previous, partPaymentsTotal: undefined }));
    }
  }

  function updatePartPaymentRow(index: number, patch: Partial<ProjectPaymentDraft>) {
    setValues((previous) => {
      const current = [...(previous.partPayments ?? [])];
      current[index] = { ...current[index], ...patch };
      return { ...previous, partPayments: current };
    });
    setErrors((previous) => ({
      ...previous,
      [`partPayment_${index}_amount`]: undefined,
      [`partPayment_${index}_date`]: undefined,
      [`partPayment_${index}_notes`]: undefined,
      partPaymentsTotal: undefined,
    }));
  }

  function removePartPaymentRow(index: number) {
    setValues((previous) => {
      const current = [...(previous.partPayments ?? [])];
      current.splice(index, 1);
      return { ...previous, partPayments: current.length > 0 ? current : undefined };
    });
    setErrors((previous) => {
      const next = { ...previous };
      delete next[`partPayment_${index}_amount`];
      delete next[`partPayment_${index}_date`];
      delete next[`partPayment_${index}_notes`];
      delete next.partPaymentsTotal;
      return next;
    });
  }

  function validateField(key: keyof ProjectFormValues) {
    const result = validateProjectForm(values);
    setErrors((previous) => ({ ...previous, [key]: result.success ? undefined : result.errors[key] }));
  }

  function submit() {
    const result = validateProjectForm(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    onSubmit(result.data);
  }

  const extraDrafts = values.partPayments ?? [];
  const chargedNum = parseCurrencyInput(values.amountCharged);
  const depositNum = parseCurrencyInput(values.depositPaid);
  const validCharged = chargedNum !== null && !Number.isNaN(chargedNum) ? chargedNum : 0;
  const validDeposit = depositNum !== null && !Number.isNaN(depositNum) ? depositNum : 0;
  const extraPaidSum = extraDrafts.reduce((sum, item) => {
    const n = parseCurrencyInput(item.amount);
    return sum + (n !== null && !Number.isNaN(n) && n > 0 ? n : 0);
  }, 0);
  const totalPaid = validDeposit + extraPaidSum;
  const previewBalance = validCharged > 0 ? Math.max(0, validCharged - totalPaid) : 0;

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: colors.canvas,
        overflow: 'hidden',
      }}
    >
      <Wash variant="screen" />
      <div
        className="no-scrollbar"
        style={{
          position: 'relative',
          flex: 1,
          overflowY: 'auto',
          paddingTop: spacing.lg,
          paddingLeft: layout.gutter,
          paddingRight: layout.gutter,
          paddingBottom: spacing.xxl,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.lg,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="h1">{title}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {subtitle}
            </AppText>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              minHeight: layout.touchTarget,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              paddingLeft: spacing.sm,
              paddingRight: spacing.sm,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
              Close
            </AppText>
          </button>
        </div>

        {aboveFields}

        <TextField
          label="Job name"
          value={values.name}
          onChangeText={(text) => setField('name', text)}
          onBlur={() => validateField('name')}
          error={errors.name}
          placeholder="Wedding gown"
          autoCapitalize="sentences"
        />

        {isTailorStaff ? (
          <TextField
            label="Quantity (outfits)"
            value={values.quantity}
            onChangeText={(text) => setField('quantity', text)}
            onBlur={() => validateField('quantity')}
            error={errors.quantity}
            placeholder="1"
            keyboardType="numeric"
            helper="Number of pieces with these measurements (e.g. 10 school uniform shirts)"
          />
        ) : (
          <Card tone="muted" style={{ gap: spacing.md }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <AppText variant="label" weight="semiBold">
                Quantity, pricing &amp; payment
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {showDepositField
                  ? 'Enter quantity & unit price (or total fee). Part payments save straight to this job.'
                  : 'Update quantity, job price, or log part payments anytime.'}
              </AppText>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: spacing.sm }}>
              <TextField
                label="Quantity"
                value={values.quantity}
                onChangeText={(text) => handleQtyOrUnitChange(text, values.unitPrice)}
                onBlur={() => validateField('quantity')}
                error={errors.quantity}
                placeholder="1"
                keyboardType="numeric"
              />
              <TextField
                label="Price per outfit (₦)"
                value={values.unitPrice}
                onChangeText={(text) => handleQtyOrUnitChange(values.quantity, text)}
                onBlur={() => validateField('unitPrice')}
                error={errors.unitPrice}
                placeholder="Optional"
                keyboardType="numeric"
              />
            </div>

            <TextField
              label="Total amount charged (₦)"
              value={values.amountCharged}
              onChangeText={(text) => setField('amountCharged', text)}
              onBlur={() => validateField('amountCharged')}
              error={errors.amountCharged}
              placeholder="e.g. 85000"
              keyboardType="numeric"
              helper={
                Number(values.quantity || '1') > 1 && values.unitPrice
                  ? `Calculated from ${values.quantity} × ₦${values.unitPrice} (editable)`
                  : 'Total agreed fee for this job (optional)'
              }
            />

          {showDepositField ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <TextField
                label={extraDrafts.length > 0 ? 'Part payment 1 (₦)' : 'Part payment received (₦)'}
                value={values.depositPaid}
                onChangeText={(text) => setField('depositPaid', text)}
                onBlur={() => validateField('depositPaid')}
                error={errors.depositPaid}
                placeholder="e.g. 40000"
                keyboardType="numeric"
                helper="Deposit paid — you can add more part payments below or log balance later"
              />

              {extraDrafts.map((draft, index) => (
                <div
                  key={index}
                  style={{
                    padding: spacing.sm + 2,
                    borderRadius: radius.md,
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: spacing.sm,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <AppText variant="caption" weight="semiBold" color={colors.ink}>
                      Part payment {index + 2}
                    </AppText>
                    <button
                      type="button"
                      aria-label={`Remove part payment ${index + 2}`}
                      onClick={() => removePartPaymentRow(index)}
                      style={{
                        minHeight: 36,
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

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.sm }}>
                    <TextField
                      label="Amount (₦)"
                      value={draft.amount}
                      onChangeText={(text) => updatePartPaymentRow(index, { amount: text })}
                      placeholder="e.g. 20000"
                      keyboardType="numeric"
                      error={errors[`partPayment_${index}_amount`]}
                    />
                    <TextField
                      label="Date"
                      value={draft.entryDate}
                      onChangeText={(text) => updatePartPaymentRow(index, { entryDate: text })}
                      placeholder="YYYY-MM-DD"
                      maxLength={10}
                      error={errors[`partPayment_${index}_date`]}
                    />
                  </div>

                  <TextField
                    label="Note (optional)"
                    value={draft.notes}
                    onChangeText={(text) => updatePartPaymentRow(index, { notes: text })}
                    placeholder="e.g. Second transfer, cash"
                    error={errors[`partPayment_${index}_notes`]}
                  />
                </div>
              ))}

              {errors.partPaymentsTotal ? (
                <AppText variant="caption" color={colors.danger}>
                  {errors.partPaymentsTotal}
                </AppText>
              ) : null}

              <button
                type="button"
                onClick={addPartPaymentRow}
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
          ) : null}

          {showDepositField && (validCharged > 0 || totalPaid > 0) ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                paddingTop: spacing.xs,
                borderTop: `1px solid ${colors.hairline}`,
              }}
            >
              {totalPaid > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Total part payments
                  </AppText>
                  <AppText variant="label" weight="bold" tabular color={colors.primary}>
                    {formatNaira(totalPaid)}
                  </AppText>
                </div>
              ) : null}
              {validCharged > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Balance remaining
                  </AppText>
                  <AppText
                    variant="label"
                    weight="bold"
                    tabular
                    color={previewBalance === 0 && totalPaid > 0 ? colors.success : colors.warning}
                  >
                    {previewBalance === 0 && totalPaid > 0 ? 'Paid in full' : formatNaira(previewBalance)}
                  </AppText>
                </div>
              ) : null}
            </div>
          ) : null}

          {paymentSection}
          </Card>
        )}

        {canAssignStaff ? (
          <Card tone="muted" style={{ gap: spacing.xs }}>
            <AppText variant="label" weight="semiBold">
              Assign to staff (Premium)
            </AppText>
            <select
              aria-label="Assign job to staff member"
              value={values.assignedStaffId ?? ''}
              onChange={(e) => {
                const staffId = e.target.value;
                const found = activeStaff.find((m) => m.id === staffId);
                setValues((previous) => ({
                  ...previous,
                  assignedStaffId: staffId,
                  assignedStaffName: found?.fullName ?? '',
                }));
              }}
              style={{
                minHeight: layout.touchTarget,
                borderRadius: radius.sm,
                border: `1px solid ${colors.borderStrong}`,
                backgroundColor: colors.surface,
                color: colors.ink,
                fontFamily: fontFamily.regular,
                fontSize: 15,
                paddingLeft: spacing.sm + 2,
                paddingRight: spacing.sm + 2,
              }}
            >
              <option value="">Unassigned (Studio owner handles)</option>
              {activeStaff.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName} ({member.role})
                </option>
              ))}
            </select>
            <AppText variant="caption" color={colors.inkMuted}>
              {activeStaff.length === 0
                ? 'No active staff yet. Add team members under Settings → Staff & team.'
                : 'Assigned staff will see this job under Assigned to me.'}
            </AppText>
          </Card>
        ) : !isTailorStaff ? (
          <AppText variant="caption" color={colors.inkMuted}>
            Need to pass this job to another tailor? After saving, use Share job brief to tailor (WhatsApp) — or upgrade to Premium to assign in-app.
          </AppText>
        ) : null}

        <TextField
          label="Date received"
          inputType="date"
          value={values.orderReceivedAt}
          onChangeText={(text) => setField('orderReceivedAt', text)}
          onBlur={() => validateField('orderReceivedAt')}
          error={errors.orderReceivedAt}
          helper="When the customer handed it over"
          placeholder="2026-12-01"
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <TextField
            label="Proposed start (schedule for later)"
            inputType="date"
            value={values.proposedStartAt}
            onChangeText={handleProposedStartChange}
            onBlur={() => validateField('proposedStartAt')}
            error={errors.proposedStartAt}
            helper={
              values.proposedStartAt && isRealISODate(values.proposedStartAt)
                ? `Scheduled for ${formatLongDate(values.proposedStartAt)} · ${dueLabel(daysUntil(values.proposedStartAt)).toLowerCase()}`
                : 'Optional · pick when you plan to start sewing, or leave blank to start anytime'
            }
            placeholder="2026-12-05"
          />

          <div
            role="group"
            aria-label="Quick start schedule"
            style={{
              display: 'flex',
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing.xs,
            }}
          >
            {[
              { label: 'Today', iso: addDaysISO(0) },
              { label: 'In 1 week', iso: addDaysISO(7) },
              { label: 'In 2 weeks', iso: addDaysISO(14) },
              { label: 'In 3 weeks', iso: addDaysISO(21) },
              { label: 'In 1 month', iso: addDaysISO(30) },
            ].map((preset) => {
              const selected = values.proposedStartAt === preset.iso;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleProposedStartChange(preset.iso)}
                  style={{
                    minHeight: 40,
                    paddingLeft: spacing.md,
                    paddingRight: spacing.md,
                    borderRadius: radius.md,
                    border: `1px solid ${selected ? colors.primary : colors.border}`,
                    backgroundColor: selected ? colors.primary : colors.surface,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <AppText
                    variant="caption"
                    weight={selected ? 'semiBold' : 'medium'}
                    color={selected ? colors.white : colors.ink}
                  >
                    {preset.label}
                  </AppText>
                </button>
              );
            })}
            {values.proposedStartAt ? (
              <button
                type="button"
                onClick={() => handleProposedStartChange('')}
                style={{
                  minHeight: 40,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.md,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.surfaceMuted,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <AppText variant="caption" weight="medium" color={colors.inkMuted}>
                  Clear
                </AppText>
              </button>
            ) : null}
          </div>
        </div>

        <TextField
          label="Due date"
          inputType="date"
          value={values.expectedDeliveryAt}
          onChangeText={(text) => {
            setDueShiftedNote(null);
            setField('expectedDeliveryAt', text);
          }}
          onBlur={() => validateField('expectedDeliveryAt')}
          error={errors.expectedDeliveryAt}
          helper={dueShiftedNote ?? 'The promised delivery date'}
          placeholder="2026-12-01"
          maxLength={10}
        />

        <TextField
          label="Description"
          value={values.description}
          onChangeText={(text) => setField('description', text)}
          onBlur={() => validateField('description')}
          error={errors.description}
          placeholder="Fabric, style, details"
          multiline
          numberOfLines={3}
        />

        <TextField
          label="Instructions"
          value={values.instructions}
          onChangeText={(text) => setField('instructions', text)}
          onBlur={() => validateField('instructions')}
          error={errors.instructions}
          placeholder="Beading on the bodice only, pick-up Saturday"
          multiline
          numberOfLines={3}
        />

        <TextField
          label="Notes"
          value={values.notes}
          onChangeText={(text) => setField('notes', text)}
          onBlur={() => validateField('notes')}
          error={errors.notes}
          placeholder="Anything worth remembering"
          multiline
          numberOfLines={3}
        />

        {children}
      </div>

      <div
        style={{
          position: 'relative',
          paddingLeft: layout.gutter,
          paddingRight: layout.gutter,
          paddingTop: spacing.md,
          paddingBottom: `calc(${spacing.lg}px + env(safe-area-inset-bottom, 0px))`,
          backgroundColor: colors.canvasDeep,
          borderTop: `1px solid ${colors.hairline}`,
        }}
      >
        <Button label={submitLabel} loading={busy} onPress={submit} />
      </div>
    </div>
  );
}

