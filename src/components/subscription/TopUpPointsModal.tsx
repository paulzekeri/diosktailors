import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { CheckIcon, CloseIcon, CreditCardIcon, MessageCircleIcon, WalletIcon } from '@/components/ui/icons';
import { repo } from '@/data';
import { systemKeys } from '@/data/queryKeys';
import { useBusiness } from '@/features/settings/queries';
import { useTopUpPoints } from '@/features/subscription/queries';
import { copyText } from '@/lib/clipboard';
import { formatNaira } from '@/lib/date';
import { openExternalUrl } from '@/lib/navigation';
import { whatsappUrl } from '@/lib/phone';
import { colors, radius, spacing } from '@/theme';

const DIOKS_BANK_DETAILS = {
  bankName: 'Zenith Bank',
  accountNumber: '1018273645',
  accountName: 'DIOKS FASHIONSUITE TECHNOLOGIES',
};

interface TopUpPointsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPoints: number;
  initialAmount?: number;
  targetPlanName?: string;
  onTopUpSuccess?: (newBalance: number) => void;
}

export function TopUpPointsModal({
  isOpen,
  onClose,
  currentPoints,
  initialAmount,
  targetPlanName,
  onTopUpSuccess,
}: TopUpPointsModalProps) {
  const toast = useToast();
  const business = useBusiness();
  const topUp = useTopUpPoints();

  const [topUpMethod, setTopUpMethod] = useState<'paystack' | 'transfer'>('paystack');
  const [amountStr, setAmountStr] = useState(() => String(initialAmount && initialAmount > 0 ? initialAmount : 1000));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAmountStr(String(initialAmount && initialAmount > 0 ? initialAmount : 1000));
    }
  }, [isOpen, initialAmount]);

  const configQuery = useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });

  if (!isOpen) return null;

  const numericAmount = Math.max(100, Math.floor(Number(amountStr) || 0));
  const studioCode = business.data?.referralCode || 'STUDIO';
  const studioName = business.data?.businessName || 'My Studio';
  const transferNarration = `DIOKS-${studioCode} - ${studioName.slice(0, 15)}`;
  const supportPhone = configQuery.data?.supportWhatsAppNumber || '+2348031234567';

  async function handleCopy(text: string, key: string) {
    const ok = await copyText(text);
    if (ok) {
      setCopiedKey(key);
      toast.show({ message: `${key} copied to clipboard`, tone: 'success' });
      setTimeout(() => setCopiedKey(null), 2500);
    }
  }

  function handleAutoPaystackTopUp() {
    if (numericAmount < 100) {
      toast.show({ message: 'Minimum top-up is 100 DOIK POINT (₦100)', tone: 'danger' });
      return;
    }

    topUp.mutate(numericAmount, {
      onSuccess: (data) => {
        toast.show({
          message: `Success! Added ${data.added.toLocaleString()} DOIK POINT via Paystack. New balance: ${data.doikCoins.toLocaleString()} DOIK POINT`,
          tone: 'success',
        });
        onTopUpSuccess?.(data.doikCoins);
        onClose();
      },
      onError: (err) => {
        toast.show({
          message: err instanceof Error ? err.message : 'Could not process top-up payment',
          tone: 'danger',
        });
      },
    });
  }

  function handleNotifySupport() {
    const message = `Hello DIOKS Support, I just made a manual bank transfer of ₦${numericAmount.toLocaleString()} to top up ${numericAmount.toLocaleString()} DOIK POINT for my studio "${studioName}" (Referral Code: ${studioCode}). Kindly confirm and allocate the points to my account. Here is my payment receipt:`;
    const url = whatsappUrl(supportPhone, message);
    if (url) {
      openExternalUrl(url);
    } else {
      openExternalUrl(`https://wa.me/?text=${encodeURIComponent(message)}`);
    }
  }

  const PRESET_CHIPS = [
    ...(initialAmount && initialAmount > 0 && initialAmount !== 1000 && initialAmount !== 2000 && initialAmount !== 5000
      ? [{ label: `+${initialAmount.toLocaleString()} pts (Exact needed)`, value: initialAmount }]
      : []),
    { label: '+1,000 pts (₦1,000)', value: 1000 },
    { label: '+2,000 pts (₦2,000)', value: 2000 },
    { label: '+3,000 pts (₦3,000)', value: 3000 },
    { label: '+5,000 pts (₦5,000)', value: 5000 },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Top up DOIK POINT"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.md,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 460,
          maxHeight: '90vh',
          backgroundColor: colors.surface,
          borderRadius: radius.xl,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          padding: spacing.lg,
          gap: spacing.md,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: spacing.md,
            right: spacing.md,
            width: 36,
            height: 36,
            borderRadius: radius.full,
            backgroundColor: colors.surfaceMuted,
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <CloseIcon size={18} color={colors.ink} />
        </button>

        {/* Modal Header */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs, paddingRight: spacing.xl }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
            <WalletIcon size={22} color={colors.primary} />
            <AppText variant="h2">Top Up DOIK POINT</AppText>
          </div>
          <AppText variant="caption" color={colors.inkMuted}>
            1 DOIK POINT = ₦1. Top up points anytime to renew, upgrade your plan, or unlock higher tiers.
          </AppText>
        </div>

        {/* Current Balance Banner */}
        <div
          style={{
            backgroundColor: colors.primaryTint,
            padding: spacing.sm,
            borderRadius: radius.md,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            border: `1px solid ${colors.primarySoft}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppText variant="micro" color={colors.primaryDeep}>
              CURRENT STUDIO BALANCE
            </AppText>
            <AppText variant="micro" color={colors.inkMuted}>
              Cash value: {formatNaira(currentPoints)}
            </AppText>
          </div>
          <AppText variant="h2" weight="bold" tabular color={colors.primary}>
            {currentPoints.toLocaleString()} DOIK POINT
          </AppText>
          {targetPlanName && initialAmount && initialAmount > 0 ? (
            <AppText variant="caption" color={colors.primaryDeep}>
              Tip: Top up <strong>{initialAmount.toLocaleString()} pts</strong> to activate{' '}
              <strong>{targetPlanName}</strong>!
            </AppText>
          ) : null}
        </div>

        {/* Amount Input & Preset Chips */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <TextField
            label="Points to Top Up (DOIK POINT)"
            value={amountStr}
            onChangeText={setAmountStr}
            keyboardType="numeric"
            placeholder="e.g. 2000"
            helper={`Payment required: ${formatNaira(numericAmount)} (1 DOIK POINT = ₦1)`}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs, paddingTop: spacing.xxs }}>
            {PRESET_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setAmountStr(String(chip.value))}
                style={{
                  padding: '6px 12px',
                  borderRadius: radius.full,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: `1px solid ${numericAmount === chip.value ? colors.primary : colors.border}`,
                  backgroundColor: numericAmount === chip.value ? colors.primaryTint : colors.surfaceWell,
                  color: numericAmount === chip.value ? colors.primaryDeep : colors.ink,
                  minHeight: 32,
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Method Switcher Tabs */}
        <div
          role="tablist"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.md,
            padding: 4,
            gap: 4,
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={topUpMethod === 'paystack'}
            onClick={() => setTopUpMethod('paystack')}
            style={{
              padding: '8px 10px',
              borderRadius: radius.sm,
              border: 'none',
              backgroundColor: topUpMethod === 'paystack' ? colors.surface : 'transparent',
              color: topUpMethod === 'paystack' ? colors.primaryDeep : colors.inkMuted,
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              boxShadow: topUpMethod === 'paystack' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            <CreditCardIcon size={16} color={topUpMethod === 'paystack' ? colors.primary : colors.inkMuted} />
            Auto Paystack
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={topUpMethod === 'transfer'}
            onClick={() => setTopUpMethod('transfer')}
            style={{
              padding: '8px 10px',
              borderRadius: radius.sm,
              border: 'none',
              backgroundColor: topUpMethod === 'transfer' ? colors.surface : 'transparent',
              color: topUpMethod === 'transfer' ? colors.primaryDeep : colors.inkMuted,
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              boxShadow: topUpMethod === 'transfer' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            <WalletIcon size={16} color={topUpMethod === 'transfer' ? colors.primary : colors.inkMuted} />
            Bank Transfer
          </button>
        </div>

        {/* Tab 1: Paystack Auto Top-Up */}
        {topUpMethod === 'paystack' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            <Card style={{ gap: spacing.xs, backgroundColor: colors.surfaceWell }}>
              <AppText variant="label" weight="semiBold">
                Instant Automatic Credit
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Pay securely with Debit Card, USSD, or Bank Account. Your account is credited with{' '}
                <strong>{numericAmount.toLocaleString()} DOIK POINT</strong> immediately upon payment.
              </AppText>
            </Card>

            <Button
              label={
                topUp.isPending
                  ? 'Connecting to Paystack...'
                  : `Pay ${formatNaira(numericAmount)} via Paystack (Instant Credit)`
              }
              variant="primary"
              icon={<CreditCardIcon size={18} color={colors.white} />}
              loading={topUp.isPending}
              onPress={handleAutoPaystackTopUp}
            />
          </div>
        ) : (
          /* Tab 2: Manual Bank Transfer to DIOKS */
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            <Card style={{ gap: spacing.xs, backgroundColor: colors.surfaceWell, border: `1px solid ${colors.border}` }}>
              <AppText variant="label" weight="semiBold">
                Official DIOKS Bank Account
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Transfer from your bank app, then send proof on WhatsApp. Admin will allocate the points to your
                studio account.
              </AppText>

              {/* Bank Details Table */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: spacing.xs,
                  paddingTop: spacing.xs,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Bank:
                  </AppText>
                  <AppText variant="body" weight="bold">
                    {DIOKS_BANK_DETAILS.bankName}
                  </AppText>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Account Number:
                  </AppText>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AppText variant="body" weight="bold" tabular>
                      {DIOKS_BANK_DETAILS.accountNumber}
                    </AppText>
                    <button
                      type="button"
                      onClick={() => void handleCopy(DIOKS_BANK_DETAILS.accountNumber, 'Account number')}
                      style={{
                        padding: '2px 8px',
                        fontSize: 11,
                        borderRadius: radius.xs,
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.surface,
                        cursor: 'pointer',
                      }}
                    >
                      {copiedKey === 'Account number' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Account Name:
                  </AppText>
                  <AppText variant="body" weight="semiBold" style={{ textAlign: 'right', fontSize: 13 }}>
                    {DIOKS_BANK_DETAILS.accountName}
                  </AppText>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Payment Narration:
                  </AppText>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      {transferNarration}
                    </AppText>
                    <button
                      type="button"
                      onClick={() => void handleCopy(transferNarration, 'Narration')}
                      style={{
                        padding: '2px 8px',
                        fontSize: 11,
                        borderRadius: radius.xs,
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.surface,
                        cursor: 'pointer',
                      }}
                    >
                      {copiedKey === 'Narration' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>
            </Card>

            {/* How Admin allocates points */}
            <div
              style={{
                backgroundColor: colors.infoSoft,
                padding: spacing.sm,
                borderRadius: radius.md,
                border: `1px solid ${colors.info}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <CheckIcon size={14} color={colors.info} />
                <AppText variant="caption" weight="bold" color={colors.info}>
                  How Admin Allocates Your Points
                </AppText>
              </div>
              <AppText variant="caption" color={colors.ink}>
                Once you send your transfer receipt to Support, Admin verifies your payment and allocates{' '}
                <strong>{numericAmount.toLocaleString()} DOIK POINT</strong> to your studio in the Admin dashboard. You
                can then activate your plan immediately with points!
              </AppText>
            </div>

            <Button
              label={`Send ₦${numericAmount.toLocaleString()} Proof on WhatsApp`}
              variant="whatsapp"
              icon={<MessageCircleIcon size={18} color={colors.white} />}
              onPress={handleNotifySupport}
            />
          </div>
        )}
      </div>
    </div>
  );
}
