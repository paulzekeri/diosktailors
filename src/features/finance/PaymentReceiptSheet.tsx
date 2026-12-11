import { useEffect, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { DownloadIcon, MessageCircleIcon } from '@/components/ui/icons';
import {
  downloadReceiptPdf,
  formatReceiptWhatsAppMessage,
  type PaymentReceiptData,
} from '@/features/finance/receipt';
import { formatLongDate, formatNaira } from '@/lib/date';
import { openExternalUrl } from '@/lib/navigation';
import { formatPhoneDisplay, toE164, whatsappUrl } from '@/lib/phone';
import { colors, radius, spacing } from '@/theme';

type Props = {
  visible: boolean;
  receipt: PaymentReceiptData | null;
  onClose: () => void;
};

export function PaymentReceiptSheet({ visible, receipt, onClose }: Props) {
  const toast = useToast();
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState<string | undefined>();

  useEffect(() => {
    if (!visible || !receipt) return;
    setPhoneInput(receipt.customerWhatsapp ? formatPhoneDisplay(receipt.customerWhatsapp) : '');
    setPhoneError(undefined);
  }, [visible, receipt]);

  if (!receipt) return null;

  const messageText = formatReceiptWhatsAppMessage(receipt);

  function handleForwardWhatsApp() {
    if (!receipt) return;
    const raw = phoneInput.trim() || receipt.customerWhatsapp;
    const e164 = toE164(raw);
    if (!e164) {
      setPhoneError('Enter a valid customer WhatsApp phone number (e.g. 0803 123 4567)');
      return;
    }
    const url = whatsappUrl(e164, messageText);
    if (!url) {
      setPhoneError('Could not build WhatsApp link for this phone number');
      return;
    }
    setPhoneError(undefined);
    openExternalUrl(url);
    toast.show({
      message: `Opening WhatsApp receipt for ${receipt.customerName}`,
      tone: 'success',
    });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(messageText);
      toast.show({ message: 'Receipt copied to clipboard', tone: 'success' });
    } catch {
      toast.show({ message: 'Copy not available here — send via WhatsApp or PDF', tone: 'default' });
    }
  }

  function handleDownloadPdf() {
    if (!receipt) return;
    try {
      const filename = downloadReceiptPdf(receipt);
      toast.show({ message: `Saved ${filename}`, tone: 'success' });
    } catch {
      toast.show({ message: 'Could not generate PDF receipt', tone: 'danger' });
    }
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Payment receipt"
      subtitle={`${receipt.receiptNumber} · ${receipt.paymentTypeLabel}`}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <Button
            label="Forward Receipt to Customer WhatsApp"
            icon={<MessageCircleIcon size={17} color={colors.white} />}
            onPress={handleForwardWhatsApp}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.xs }}>
            <Button label="Copy receipt" variant="secondary" onPress={() => void handleCopy()} />
            <Button
              label="Save PDF"
              variant="secondary"
              icon={<DownloadIcon size={15} color={colors.ink} />}
              onPress={handleDownloadPdf}
            />
          </div>
          <Button label="Done" variant="ghost" onPress={onClose} />
        </div>
      }
    >
      {/* Visual Receipt Card */}
      <div
        style={{
          padding: spacing.md,
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
          border: `1.5px solid ${receipt.isFullSettlement ? colors.success : colors.primary}`,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.sm,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: spacing.sm,
            paddingBottom: spacing.sm,
            borderBottom: `1px dashed ${colors.border}`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <AppText variant="label" weight="bold">
              {receipt.studioName}
            </AppText>
            {receipt.studioPhone ? (
              <AppText variant="caption" color={colors.inkMuted} tabular>
                {receipt.studioPhone}
              </AppText>
            ) : null}
          </div>
          <div style={{ textAlign: 'right' }}>
            <AppText
              variant="micro"
              weight="bold"
              color={receipt.isFullSettlement ? colors.success : colors.primaryDeep}
            >
              {receipt.isFullSettlement ? 'PAID IN FULL' : 'ADVANCE RECEIPT'}
            </AppText>
            <AppText variant="caption" color={colors.inkMuted} tabular>
              {receipt.receiptNumber}
            </AppText>
          </div>
        </div>

        {/* Highlighted Amount Paid Now */}
        <div
          style={{
            padding: spacing.sm + 2,
            borderRadius: radius.md,
            backgroundColor: receipt.isFullSettlement ? colors.primaryTint : colors.surfaceMuted,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: spacing.sm,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <AppText variant="caption" color={colors.inkMuted}>
              Amount paid now
            </AppText>
            <AppText variant="caption" weight="semiBold" color={colors.ink}>
              {receipt.paymentTypeLabel}
            </AppText>
          </div>
          <AppText variant="h2" weight="bold" tabular color={colors.primary}>
            {formatNaira(receipt.paymentAmount)}
          </AppText>
        </div>

        {/* Receipt Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ReceiptRow label="Customer" value={receipt.customerName} />
          <ReceiptRow
            label="Job"
            value={receipt.quantity > 1 ? `${receipt.projectName} (x${receipt.quantity})` : receipt.projectName}
          />
          <ReceiptRow label="Date" value={formatLongDate(receipt.paymentDate)} />
          {receipt.totalCharged > 0 ? (
            <ReceiptRow label="Total fee" value={formatNaira(receipt.totalCharged)} tabular />
          ) : null}
          <ReceiptRow label="Total paid so far" value={formatNaira(receipt.totalPaidAfterThis)} tabular />
          {receipt.totalCharged > 0 ? (
            <ReceiptRow
              label="Balance left"
              value={receipt.remainingBalance === 0 ? '₦0 (Settled)' : formatNaira(receipt.remainingBalance)}
              valueColor={receipt.remainingBalance === 0 ? colors.success : colors.warning}
              tabular
            />
          ) : null}
          {receipt.paymentNotes ? <ReceiptRow label="Note" value={receipt.paymentNotes} /> : null}
        </div>
      </div>

      {/* Customer WhatsApp Number */}
      <TextField
        label="Customer WhatsApp number"
        value={phoneInput}
        onChangeText={(text) => {
          setPhoneInput(text);
          if (phoneError) setPhoneError(undefined);
        }}
        placeholder="e.g. 0803 123 4567"
        keyboardType="phone-pad"
        helper="Receipt will be pushed directly to this WhatsApp number."
        error={phoneError}
      />
    </Sheet>
  );
}

function ReceiptRow({
  label,
  value,
  valueColor = colors.ink,
  tabular = false,
}: {
  label: string;
  value: string;
  valueColor?: string;
  tabular?: boolean;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.sm }}>
      <AppText variant="caption" color={colors.inkMuted}>
        {label}
      </AppText>
      <AppText variant="caption" weight="semiBold" color={valueColor} tabular={tabular} style={{ textAlign: 'right' }}>
        {value}
      </AppText>
    </div>
  );
}
