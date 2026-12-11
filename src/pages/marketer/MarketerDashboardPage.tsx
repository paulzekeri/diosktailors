import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LocationPicker } from '@/components/ui/LocationPicker';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  useMarketerPayouts,
  useMarketerProfile,
  useMarketerReferrals,
  useRequestMarketerPayout,
  useUpdateMarketerProfile,
} from '@/features/marketer/queries';
import { useSystemConfig } from '@/features/system/queries';
import { formatLongDate } from '@/lib/date';
import { formatStudioLocation } from '@/lib/locations';
import { openExternalUrl } from '@/lib/navigation';
import { alpha, colors, fontFamily, layout, radius, spacing } from '@/theme';

type TabKey = 'referrals' | 'payouts' | 'profile';

const STATUS_STYLE = {
  pending: { bg: colors.warningSoft, fg: colors.warning, label: 'Pending' },
  approved: { bg: colors.infoSoft, fg: colors.info, label: 'Approved' },
  paid: { bg: colors.successSoft, fg: colors.success, label: 'Paid' },
  rejected: { bg: colors.dangerSoft, fg: colors.danger, label: 'Rejected' },
} as const;

export function MarketerDashboardPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { signOut } = useAuth();
  const profile = useMarketerProfile();
  const referrals = useMarketerReferrals();
  const payouts = useMarketerPayouts();
  const sysConfig = useSystemConfig();
  const updateProfile = useUpdateMarketerProfile();
  const requestPayout = useRequestMarketerPayout();

  const [tab, setTab] = useState<TabKey>('referrals');
  const [copied, setCopied] = useState(false);

  // Payout form state
  const [pointsRequested, setPointsRequested] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [cryptoWalletAddress, setCryptoWalletAddress] = useState('');
  const [payoutNote, setPayoutNote] = useState('');

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [state, setState] = useState('Lagos');
  const [town, setTown] = useState('');

  useEffect(() => {
    if (!profile.data) return;
    setFullName(profile.data.fullName);
    setPhoneNumber(profile.data.phoneNumber);
    setCountry(profile.data.country || 'Nigeria');
    setState(profile.data.state || 'Lagos');
    setTown(profile.data.town || '');
    setBankName((prev) => prev || profile.data.bankName || '');
    setAccountNumber((prev) => prev || profile.data.accountNumber || '');
    setAccountName((prev) => prev || profile.data.accountName || profile.data.fullName);
    setCryptoWalletAddress((prev) => prev || profile.data.cryptoWalletAddress || '');
  }, [profile.data]);

  const minPayout = sysConfig.data?.minPayoutPoints ?? 2000;
  const bonusPerRef = sysConfig.data?.referralBonusCoins ?? 500;
  const mkt = profile.data;
  const refList = referrals.data ?? [];
  const payoutList = payouts.data ?? [];
  const subscribedCount = refList.filter((r) => r.status === 'subscribed').length;
  const trialCount = refList.filter((r) => r.status === 'trial').length;
  const totalPaidNgn = payoutList
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.amountNgn, 0);

  async function copyCode() {
    if (!mkt?.referralCode) return;
    try {
      await navigator.clipboard.writeText(mkt.referralCode);
      setCopied(true);
      toast.show({ message: `Copied ${mkt.referralCode}`, tone: 'success' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.show({ message: `Your code is ${mkt.referralCode}`, tone: 'default' });
    }
  }

  function shareOnWhatsApp() {
    if (!mkt?.referralCode) return;
    const msg = `Hello! Keep all your customer measurements, job due dates, payments and profit per outfit in one book with DIOKS FashionSuite. Use my referral code ${mkt.referralCode} when you register:`;
    openExternalUrl(`https://wa.me/?text=${encodeURIComponent(msg)}`);
  }

  function handleRequestPayout() {
    const pts = Math.floor(Number(pointsRequested) || 0);
    if (pts < minPayout) {
      toast.show({
        message: `Minimum payout is ${minPayout.toLocaleString()} DOIK POINT.`,
        tone: 'danger',
      });
      return;
    }
    if (!bankName.trim() || !accountNumber.trim() || !accountName.trim()) {
      toast.show({ message: 'Enter your bank name, account number, and account name.', tone: 'danger' });
      return;
    }

    requestPayout.mutate(
      {
        pointsRequested: pts,
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
        cryptoWalletAddress: cryptoWalletAddress.trim() || undefined,
        note: payoutNote.trim() || undefined,
      },
      {
        onSuccess: () => {
          setPointsRequested('');
          setPayoutNote('');
          toast.show({ message: 'Payout request submitted for Paystack transfer.', tone: 'success' });
        },
        onError: (err) => {
          toast.show({
            message: err instanceof Error ? err.message : repositoryErrorCopy[toRepositoryError(err).code],
            tone: 'danger',
          });
        },
      },
    );
  }

  function handleSaveProfile() {
    if (fullName.trim().length < 2) {
      toast.show({ message: 'Enter your full name.', tone: 'danger' });
      return;
    }
    updateProfile.mutate(
      {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        country,
        state,
        town: town.trim(),
        bankName: bankName.trim() || undefined,
        accountNumber: accountNumber.trim() || undefined,
        accountName: accountName.trim() || undefined,
        cryptoWalletAddress: cryptoWalletAddress.trim() || undefined,
      },
      {
        onSuccess: () => toast.show({ message: 'Marketer profile updated.', tone: 'success' }),
        onError: (err) =>
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(err).code],
            tone: 'danger',
          }),
      },
    );
  }

  if (profile.isLoading) {
    return (
      <div style={{ padding: spacing.lg, maxWidth: 880, margin: '0 auto' }}>
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (!mkt) {
    return (
      <div style={{ padding: spacing.lg, maxWidth: 640, margin: '0 auto' }}>
        <Card style={{ gap: spacing.md }}>
          <AppText variant="h2">Marketer account not found</AppText>
          <Button
            label="Sign out"
            variant="secondary"
            onPress={() => void signOut().then(() => navigate('/login', { replace: true }))}
          />
        </Card>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.canvas, padding: spacing.lg, paddingBottom: 72 }}>
      <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <AppText variant="caption" color={colors.primary} weight="semiBold">
              DIOKS MARKETER PORTAL
            </AppText>
            <AppText variant="h1">{mkt.fullName}</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {formatStudioLocation(mkt)} · {mkt.email}
            </AppText>
          </div>
          <Button
            label="Sign out"
            variant="ghost"
            onPress={() => void signOut().then(() => navigate('/login', { replace: true }))}
          />
        </div>

        {/* Referral Code Card */}
        <Card
          style={{
            backgroundColor: colors.primaryTint,
            borderColor: colors.primarySoft,
            gap: spacing.md,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
              <AppText variant="caption" color={colors.primaryDeep} weight="semiBold">
                YOUR UNIQUE REFERRAL CODE
              </AppText>
              <AppText
                variant="display"
                tabular
                color={colors.primaryDeep}
                style={{ fontFamily: fontFamily.bold, letterSpacing: '0.04em' }}
              >
                {mkt.referralCode}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Earn {bonusPerRef.toLocaleString()} DOIK POINT (₦{bonusPerRef.toLocaleString()}) whenever a tailor
                subscribes using your code.
              </AppText>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.sm }}>
              <Button
                label={copied ? 'Copied!' : 'Copy code'}
                variant="secondary"
                onPress={() => void copyCode()}
              />
              <Button label="Share on WhatsApp" onPress={shareOnWhatsApp} />
            </div>
          </div>
        </Card>

        {/* KPI Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: spacing.md,
          }}
        >
          <Card style={{ gap: spacing.xxs }}>
            <AppText variant="caption" color={colors.inkMuted}>
              Available balance
            </AppText>
            <AppText variant="h1" tabular color={colors.primary}>
              {mkt.doikPoints.toLocaleString()} DOIK POINT
            </AppText>
            <AppText variant="caption" tabular color={colors.inkSubtle}>
              Cash value: ₦{mkt.doikPoints.toLocaleString()}
            </AppText>
          </Card>

          <Card style={{ gap: spacing.xxs }}>
            <AppText variant="caption" color={colors.inkMuted}>
              Subscribed tailors
            </AppText>
            <AppText variant="h1" tabular color={colors.success}>
              {subscribedCount}
            </AppText>
            <AppText variant="caption" tabular color={colors.inkSubtle}>
              {trialCount} currently on 14-day trial
            </AppText>
          </Card>

          <Card style={{ gap: spacing.xxs }}>
            <AppText variant="caption" color={colors.inkMuted}>
              Total paid out
            </AppText>
            <AppText variant="h1" tabular>
              ₦{totalPaidNgn.toLocaleString()}
            </AppText>
            <AppText variant="caption" color={colors.inkSubtle}>
              Min payout: {minPayout.toLocaleString()} DOIK POINT
            </AppText>
          </Card>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Marketer sections"
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: spacing.xs,
            borderBottom: `1px solid ${colors.border}`,
            paddingBottom: spacing.xs,
          }}
        >
          {(
            [
              { key: 'referrals', label: `Referrals (${refList.length})` },
              { key: 'payouts', label: `Payouts (${payoutList.length})` },
              { key: 'profile', label: 'Profile & Bank' },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                style={{
                  minHeight: layout.touchTarget,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.sm,
                  border: active ? `1px solid ${colors.primary}` : `1px solid transparent`,
                  backgroundColor: active ? colors.primaryTint : 'transparent',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <AppText
                  variant="label"
                  weight="semiBold"
                  color={active ? colors.primaryDeep : colors.inkMuted}
                >
                  {item.label}
                </AppText>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {tab === 'referrals' ? (
          <Card style={{ gap: spacing.md }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="h3">Referred tailors</AppText>
              <AppText variant="caption" tabular color={colors.inkMuted}>
                {subscribedCount} paid · {trialCount} trial
              </AppText>
            </div>
            {refList.length === 0 ? (
              <AppText variant="body" color={colors.inkMuted}>
                No tailors have registered with {mkt.referralCode} yet. Share your code on WhatsApp to start earning DOIK POINT.
              </AppText>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {refList.map((ref, idx) => (
                  <div
                    key={ref.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: spacing.md,
                      paddingTop: spacing.sm,
                      paddingBottom: spacing.sm,
                      borderBottom: idx < refList.length - 1 ? `1px solid ${colors.border}` : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <AppText variant="label">{ref.inviteeBusinessName}</AppText>
                      <AppText variant="caption" color={colors.inkMuted}>
                        {ref.inviteeLocation || 'Location not set'} · Joined {formatLongDate(ref.joinedAt)}
                      </AppText>
                    </div>
                    <AppText
                      variant="caption"
                      weight="semiBold"
                      color={ref.status === 'subscribed' ? colors.success : colors.warning}
                    >
                      {ref.status === 'subscribed' ? `+${bonusPerRef} DOIK POINT` : 'On 14-day trial'}
                    </AppText>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ) : null}

        {tab === 'payouts' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
            <Card style={{ gap: spacing.md }}>
              <AppText variant="h3">Request payout</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                1 DOIK POINT = ₦1. Approved requests are transferred straight to your bank via Paystack.
              </AppText>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: spacing.md,
                }}
              >
                <TextField
                  label={`Points to withdraw (Min ${minPayout.toLocaleString()})`}
                  value={pointsRequested}
                  onChangeText={setPointsRequested}
                  keyboardType="numeric"
                  placeholder={String(minPayout)}
                />
                <TextField
                  label="Bank name"
                  value={bankName}
                  onChangeText={setBankName}
                  placeholder="e.g. GTBank, Access, Ecobank Ghana"
                />
                <TextField
                  label="Account number"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  keyboardType="number-pad"
                  placeholder="0123456789"
                />
                <TextField
                  label="Account name"
                  value={accountName}
                  onChangeText={setAccountName}
                  placeholder={mkt.fullName}
                />
              </div>

              <TextField
                label="Crypto wallet address (optional — for future DOIK token payout)"
                value={cryptoWalletAddress}
                onChangeText={setCryptoWalletAddress}
                placeholder="0x... or Solana wallet (optional)"
              />

              <TextField
                label="Note (optional)"
                value={payoutNote}
                onChangeText={setPayoutNote}
                placeholder="Batch notes for admin review"
              />

              <Button
                label="Submit payout request"
                onPress={handleRequestPayout}
                loading={requestPayout.isPending}
                disabled={mkt.doikPoints < minPayout}
              />
              {mkt.doikPoints < minPayout ? (
                <AppText variant="caption" color={colors.inkMuted}>
                  You need at least {minPayout.toLocaleString()} DOIK POINT before requesting a payout.
                </AppText>
              ) : null}
            </Card>

            <Card style={{ gap: spacing.md }}>
              <AppText variant="h3">Payout history</AppText>
              {payoutList.length === 0 ? (
                <AppText variant="body" color={colors.inkMuted}>
                  No payout requests yet.
                </AppText>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                  {payoutList.map((item) => {
                    const meta = STATUS_STYLE[item.status];
                    return (
                      <div
                        key={item.id}
                        style={{
                          padding: spacing.md,
                          borderRadius: radius.sm,
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.surfaceMuted,
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          gap: spacing.sm,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <AppText variant="label" tabular>
                            ₦{item.amountNgn.toLocaleString()} ({item.pointsRequested.toLocaleString()} DOIK POINT)
                          </AppText>
                          <AppText variant="caption" color={colors.inkMuted}>
                            {item.bankName} · {item.accountNumber} ({item.accountName})
                          </AppText>
                          <AppText variant="caption" color={colors.inkSubtle}>
                            Requested {formatLongDate(item.requestedAt)}
                            {item.paystackReference ? ` · Ref: ${item.paystackReference}` : ''}
                          </AppText>
                        </div>
                        <span
                          style={{
                            alignSelf: 'flex-start',
                            paddingLeft: spacing.sm,
                            paddingRight: spacing.sm,
                            paddingTop: 4,
                            paddingBottom: 4,
                            borderRadius: radius.sm,
                            backgroundColor: meta.bg,
                            color: meta.fg,
                            fontSize: 12,
                            fontWeight: 600,
                            border: `1px solid ${alpha(meta.fg, 0.25)}`,
                          }}
                        >
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        ) : null}

        {tab === 'profile' ? (
          <Card style={{ gap: spacing.md }}>
            <AppText variant="h3">Marketer profile &amp; default bank</AppText>
            <TextField label="Full name" value={fullName} onChangeText={setFullName} />
            <TextField
              label="WhatsApp / Phone number"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
            />
            <LocationPicker
              country={country}
              state={state}
              town={town}
              onChangeCountry={setCountry}
              onChangeState={setState}
              onChangeTown={setTown}
              compact
            />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: spacing.md,
              }}
            >
              <TextField label="Default bank name" value={bankName} onChangeText={setBankName} />
              <TextField
                label="Account number"
                value={accountNumber}
                onChangeText={setAccountNumber}
                keyboardType="number-pad"
              />
              <TextField label="Account name" value={accountName} onChangeText={setAccountName} />
            </div>
            <TextField
              label="Crypto wallet address (optional)"
              value={cryptoWalletAddress}
              onChangeText={setCryptoWalletAddress}
              placeholder="0x... or Solana wallet"
            />
            <Button
              label="Save marketer profile"
              onPress={handleSaveProfile}
              loading={updateProfile.isPending}
            />
          </Card>
        ) : null}
      </div>
    </div>
  );
}
