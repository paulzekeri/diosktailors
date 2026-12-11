import { useEffect, useMemo, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type Customer,
  type FinanceEntry,
  type FinanceEntryType,
  type FinanceSource,
  type Project,
} from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { PaymentReceiptSheet } from '@/features/finance/PaymentReceiptSheet';
import { useCreateFinanceEntry, useDeleteFinanceEntry, useUpdateFinanceEntry } from '@/features/finance/queries';
import { buildPaymentReceipt, type PaymentReceiptData } from '@/features/finance/receipt';
import { collectReceivables } from '@/features/finance/summary';
import { validateFinanceForm, type FinanceFormValues } from '@/features/finance/validation';
import { featureAllowed } from '@/features/plans/entitlements';
import { useBusiness } from '@/features/settings/queries';
import { usePlanKey } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import { formatNaira, todayISO } from '@/lib/date';
import type { FieldErrors } from '@/lib/forms';
import { colors, layout, radius, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Initial tab/type when opening the add sheet. */
  initialType?: FinanceEntryType;
  /** Optional specific source preset (e.g. 'other_income' or 'materials'). */
  initialSource?: FinanceSource;
  /** Pre-fill date when opening from a specific month or day. */
  initialDate?: string;
  /** Pre-select a customer job when opening from a job detail screen. */
  initialProjectId?: string;
  /** When provided, edits this entry instead of creating a new one. */
  editing?: FinanceEntry | null;
  projects: ReadonlyArray<Project>;
  customers: ReadonlyArray<Customer>;
  entries: ReadonlyArray<FinanceEntry>;
};

const SIMPLE_INCOME_OPTIONS: ReadonlyArray<{ source: FinanceSource; label: string }> = [
  { source: 'other_income', label: 'Other income' },
  { source: 'job_payment', label: 'Customer job' },
];

export function FinanceEntrySheet({
  visible,
  onClose,
  initialType = 'expense',
  initialSource,
  initialDate,
  initialProjectId,
  editing,
  projects,
  customers,
  entries,
}: Props) {
  const toast = useToast();
  const { session } = useAuth();
  const planKey = usePlanKey();
  const sysConfig = useSystemConfig();
  const businessQuery = useBusiness();
  const create = useCreateFinanceEntry();
  const update = useUpdateFinanceEntry();
  const remove = useDeleteFinanceEntry();
  const canSendReceipts = featureAllowed('payment_receipts', planKey, session?.staffRole, sysConfig.data);

  const [values, setValues] = useState<FinanceFormValues>({
    type: initialType,
    source: initialSource ?? (initialType === 'income' ? 'other_income' : 'general'),
    title: '',
    amount: '',
    entryDate: initialDate ?? todayISO(),
    projectId: '',
    notes: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showExtras, setShowExtras] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptData | null>(null);

  const receivables = useMemo(
    () => collectReceivables(projects, customers, entries).items,
    [projects, customers, entries],
  );

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status !== 'archived'),
    [projects],
  );

  const customerNames = useMemo(
    () => new Map(customers.map((c) => [c.id, c.fullName])),
    [customers],
  );

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    setConfirmDelete(false);
    setActiveReceipt(null);
    if (editing) {
      setValues({
        type: editing.type,
        source: editing.source,
        title: editing.title,
        amount: String(editing.amount),
        entryDate: editing.entryDate,
        projectId: editing.projectId ?? '',
        notes: editing.notes ?? '',
      });
      setShowExtras(Boolean(editing.notes || (editing.type === 'expense' && editing.projectId)));
    } else {
      const defaultSource =
        initialSource ?? (initialType === 'income' ? 'other_income' : 'general');
      setValues({
        type: initialType,
        source: defaultSource,
        title: '',
        amount: '',
        entryDate: initialDate ?? todayISO(),
        projectId: initialProjectId ?? '',
        notes: '',
      });
      setShowExtras(Boolean(initialProjectId));
    }
  }, [visible, editing, initialType, initialSource, initialDate, initialProjectId]);

  function switchType(nextType: FinanceEntryType) {
    const defaultSource: FinanceSource = nextType === 'income' ? 'other_income' : 'general';
    setValues((prev) => ({
      ...prev,
      type: nextType,
      source: defaultSource,
      projectId: nextType === 'income' ? '' : prev.projectId,
    }));
    setErrors({});
  }

  function pickSource(source: FinanceSource) {
    setValues((prev) => ({
      ...prev,
      source,
      projectId: source === 'job_payment' || prev.type === 'expense' ? prev.projectId : '',
    }));
    setErrors((prev) => ({ ...prev, source: undefined }));
  }

  function applyReceivable(projectId: string) {
    const found = receivables.find((item) => item.project.id === projectId);
    if (!found) return;
    const label = found.paid > 0 ? 'Balance payment' : 'Part payment';
    setValues((prev) => ({
      ...prev,
      projectId: found.project.id,
      title: `${label} · ${found.project.name}`,
      amount: String(found.balance),
    }));
    setErrors((prev) => ({ ...prev, title: undefined, amount: undefined }));
  }

  function handleSave() {
    const result = validateFinanceForm(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    const linkedProject = result.data.projectId
      ? projects.find((p) => p.id === result.data.projectId)
      : undefined;

    if (editing) {
      update.mutate(
        {
          id: editing.id,
          patch: {
            type: result.data.type,
            source: result.data.source,
            title: result.data.title,
            amount: result.data.amount,
            entryDate: result.data.entryDate,
            projectId: result.data.projectId,
            customerId: linkedProject?.customerId,
            notes: result.data.notes,
          },
        },
        {
          onSuccess: () => {
            toast.show({ message: 'Entry updated', tone: 'success' });
            onClose();
          },
          onError: (caught) => {
            toast.show({ message: repositoryErrorCopy[toRepositoryError(caught).code], tone: 'danger' });
          },
        },
      );
      return;
    }

    create.mutate(
      {
        type: result.data.type,
        source: result.data.source,
        title: result.data.title,
        amount: result.data.amount,
        entryDate: result.data.entryDate,
        projectId: result.data.projectId,
        customerId: linkedProject?.customerId,
        notes: result.data.notes,
      },
      {
        onSuccess: (created) => {
          toast.show({
            message: `${created.type === 'income' ? 'Income' : 'Expense'} saved · ${formatNaira(created.amount)}`,
            tone: 'success',
          });
          onClose();
        },
        onError: (caught) => {
          toast.show({ message: repositoryErrorCopy[toRepositoryError(caught).code], tone: 'danger' });
        },
      },
    );
  }

  function handleDelete() {
    if (!editing) return;
    setConfirmDelete(false);
    remove.mutate(editing.id, {
      onSuccess: () => {
        toast.show({ message: 'Entry deleted' });
        onClose();
      },
      onError: (caught) => {
        toast.show({ message: repositoryErrorCopy[toRepositoryError(caught).code], tone: 'danger' });
      },
    });
  }

  const busy = create.isPending || update.isPending || remove.isPending;
  const isJobPayment = values.type === 'income' && values.source === 'job_payment';

  const titleLabel =
    values.type === 'income'
      ? isJobPayment
        ? 'Payment description'
        : 'What did you sell or earn from?'
      : 'What did you spend on?';

  const titlePlaceholder =
    values.type === 'income'
      ? isJobPayment
        ? 'e.g. Part payment · Wedding gown'
        : 'e.g. Sold 3 yards lining, thread, buttons'
      : 'e.g. Light bill, fuel, generator repair, lining, food, weaving';

  function openReceipt() {
    if (!editing) return;
    const linkedProject = editing.projectId ? projects.find((p) => p.id === editing.projectId) : undefined;
    const custId = editing.customerId ?? linkedProject?.customerId;
    const linkedCustomer = custId ? customers.find((c) => c.id === custId) : undefined;

    let paymentIndex = 1;
    let totalPaidAfterThis = editing.amount;
    if (linkedProject) {
      const chronological = entries
        .filter(
          (item) =>
            item.type === 'income' &&
            item.source === 'job_payment' &&
            item.projectId === linkedProject.id,
        )
        .sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.createdAt.localeCompare(b.createdAt));
      const idx = chronological.findIndex((item) => item.id === editing.id);
      if (idx >= 0) {
        paymentIndex = idx + 1;
        totalPaidAfterThis = chronological.slice(0, idx + 1).reduce((sum, item) => sum + item.amount, 0);
      }
    }

    setActiveReceipt(
      buildPaymentReceipt({
        business: businessQuery.data,
        customer: linkedCustomer,
        customerName: linkedCustomer?.fullName ?? 'Customer',
        customerPhone: linkedCustomer?.whatsappE164 || linkedCustomer?.phoneE164,
        project: linkedProject ?? {
          id: editing.id,
          name: editing.title,
          quantity: 1,
          amountCharged: editing.amount,
          expectedDeliveryAt: editing.entryDate,
        },
        paymentAmount: editing.amount,
        paymentDate: editing.entryDate,
        paymentNotes: editing.notes,
        paymentIndex,
        totalPaidAfterThis,
        receiptId: editing.id,
      }),
    );
  }

  return (
    <>
      <Sheet
        visible={visible && activeReceipt === null}
        onClose={onClose}
        title={editing ? 'Edit entry' : values.type === 'income' ? 'Record income' : 'Record expense'}
        subtitle={
          values.type === 'income'
            ? 'Enter what came in and the amount.'
            : 'Write anything you spent on — supplies, weaving, bills, fuel, or food.'
        }
        footer={
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {editing && editing.type === 'income' && canSendReceipts ? (
              <Button
                label="Generate & Send Receipt"
                variant="secondary"
                disabled={busy}
                onPress={openReceipt}
              />
            ) : null}
            <Button
              label={editing ? 'Save changes' : values.type === 'income' ? 'Save income' : 'Save expense'}
              loading={busy}
              onPress={handleSave}
            />
            {editing ? (
              <Button
                label="Delete entry"
                variant="danger"
                disabled={busy}
                onPress={() => setConfirmDelete(true)}
              />
            ) : null}
          </div>
        }
      >
        <SegmentedTabs<FinanceEntryType>
          accessibilityLabel="Entry type"
          value={values.type}
          onChange={switchType}
          options={[
            { value: 'income', label: 'Income (+)' },
            { value: 'expense', label: 'Expense (-)' },
          ]}
        />

        {/* Income only needs 2 clear choices: Other income (free text) or Customer job */}
        {values.type === 'income' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="caption" color={colors.inkMuted}>
              Income from
            </AppText>
            <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {SIMPLE_INCOME_OPTIONS.map((option) => {
                const selected =
                  option.source === 'other_income'
                    ? values.source === 'other_income' || values.source === 'item_sale'
                    : values.source === option.source;
                return (
                  <button
                    key={option.source}
                    type="button"
                    onClick={() => pickSource(option.source)}
                    style={{
                      minHeight: 38,
                      paddingLeft: spacing.md,
                      paddingRight: spacing.md,
                      borderRadius: radius.full,
                      border: `1.5px solid ${selected ? colors.primary : colors.border}`,
                      backgroundColor: selected ? colors.primaryTint : colors.surface,
                      cursor: 'pointer',
                    }}
                  >
                    <AppText
                      variant="caption"
                      weight={selected ? 'semiBold' : 'medium'}
                      color={selected ? colors.primaryDeep : colors.ink}
                    >
                      {option.label}
                    </AppText>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* If recording a job payment, let tailor tap an unpaid job to auto-fill */}
        {isJobPayment && !editing && receivables.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="caption" color={colors.inkMuted}>
              Pick a job with balance (optional)
            </AppText>
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
              {receivables.slice(0, 6).map((item) => {
                const selected = values.projectId === item.project.id;
                return (
                  <button
                    key={item.project.id}
                    type="button"
                    onClick={() => applyReceivable(item.project.id)}
                    style={{
                      width: '100%',
                      minHeight: 44,
                      padding: `${spacing.xs}px ${spacing.md}px`,
                      borderRadius: radius.sm,
                      border: `1px solid ${selected ? colors.primary : item.isDebtor ? colors.danger : colors.hairline}`,
                      backgroundColor: selected ? colors.primaryTint : colors.surfaceMuted,
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: spacing.sm,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" numberOfLines={1} style={{ flex: 1 }}>
                      {item.project.name} · {item.customerName}
                      {item.isDebtor ? ' · Debtor' : ''}
                    </AppText>
                    <AppText
                      variant="caption"
                      weight="bold"
                      tabular
                      color={item.isDebtor ? colors.danger : colors.primary}
                    >
                      Bal {formatNaira(item.balance)}
                    </AppText>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Free-text description first + Amount right below */}
        <TextField
          label={titleLabel}
          value={values.title}
          onChangeText={(text) => {
            setValues((prev) => ({ ...prev, title: text }));
            if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
          }}
          placeholder={titlePlaceholder}
          autoCapitalize="sentences"
          error={errors.title}
        />

        <TextField
          label="Amount (₦)"
          value={values.amount}
          onChangeText={(text) => {
            setValues((prev) => ({ ...prev, amount: text }));
            if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
          }}
          placeholder="e.g. 4500"
          keyboardType="numeric"
          error={errors.amount}
        />

        <TextField
          label="Date"
          value={values.entryDate}
          onChangeText={(text) => {
            setValues((prev) => ({ ...prev, entryDate: text }));
            if (errors.entryDate) setErrors((prev) => ({ ...prev, entryDate: undefined }));
          }}
          placeholder="YYYY-MM-DD"
          maxLength={10}
          error={errors.entryDate}
        />

        {!showExtras ? (
          <button
            type="button"
            onClick={() => setShowExtras(true)}
            style={{
              alignSelf: 'flex-start',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              minHeight: 32,
            }}
          >
            <AppText variant="caption" weight="semiBold" color={colors.primary}>
              + Add note or link to a job (optional)
            </AppText>
          </button>
        ) : (
          <>
            {(values.type === 'expense' || isJobPayment) && activeProjects.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                <AppText variant="label">
                  Link to a customer job <AppText variant="caption" color={colors.inkMuted}>(optional)</AppText>
                </AppText>
                <select
                  aria-label="Link to a customer job"
                  value={values.projectId}
                  onChange={(event) => setValues((prev) => ({ ...prev, projectId: event.target.value }))}
                  style={{
                    width: '100%',
                    minHeight: layout.touchTarget,
                    paddingLeft: spacing.md,
                    paddingRight: spacing.md,
                    borderRadius: radius.md,
                    border: `1px solid ${colors.borderStrong}`,
                    backgroundColor: colors.surface,
                    color: colors.ink,
                    fontSize: 15,
                  }}
                >
                  <option value="">General studio / not tied to one job</option>
                  {activeProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} — {customerNames.get(project.customerId) ?? 'Customer'}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <TextField
              label="Notes (optional)"
              value={values.notes}
              onChangeText={(text) => {
                setValues((prev) => ({ ...prev, notes: text }));
                if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
              }}
              placeholder="Transfer reference, market shop, or extra detail"
              multiline
              numberOfLines={2}
              error={errors.notes}
            />
          </>
        )}
      </Sheet>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete this entry?"
        message="This will remove the transaction from your monthly income and profit calculations."
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />

      <PaymentReceiptSheet
        visible={visible && activeReceipt !== null}
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </>
  );
}
