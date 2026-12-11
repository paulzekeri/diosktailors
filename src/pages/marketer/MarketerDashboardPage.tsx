import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LocationPicker } from '@/components/ui/LocationPicker';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import {
  CreditCardIcon,
  CustomersIcon,
  HelpIcon,
  MessageCircleIcon,
  SettingsIcon,
  ShareIcon,
  SparklesIcon,
  WalletIcon,
} from '@/components/ui/icons';
import { repo, repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  useMarketerPayouts,
  useMarketerProfile,
  useMarketerReferrals,
  useRequestMarketerPayout,
  useUpdateMarketerProfile,
} from '@/features/marketer/queries';
import { PLAN_NAMES, referralBonusForPlan } from '@/features/plans/entitlements';
import { useSystemConfig } from '@/features/system/queries';
import { formatLongDate } from '@/lib/date';
import { formatStudioLocation } from '@/lib/locations';
import { openExternalUrl } from '@/lib/navigation';
import { whatsappUrl } from '@/lib/phone';
import { alpha, colors, fontFamily, layout, radius, spacing } from '@/theme';

type TabKey = 'referrals' | 'payouts' | 'settings' | 'support';

const STATUS_STYLE = {
  pending: { bg: colors.warningSoft, fg: colors.warning, label: 'Pending Admin Review' },
  approved: { bg: colors.infoSoft, fg: colors.info, label: 'Approved (Queued)' },
  paid: { bg: colors.successSoft, fg: colors.success, label: 'Paid to Bank' },
  rejected: { bg: colors.dangerSoft, fg: colors.danger, label: 'Rejected & Refunded' },
} as const;

function buildMarketerFaq(bonuses: {
  basic: number;
  standard: number;
  premium: number;
  premiumPro: number;
  minPayout: number;
}): ReadonlyArray<{ q: string; a: string }> {
  return [
    {
      q: 'How much do I earn per tailor?',
      a: `Rewards depend on the annual plan the tailor activates: Basic (${bonuses.basic.toLocaleString()} DOIK POINT / ₦${bonuses.basic.toLocaleString()}), Standard (${bonuses.standard.toLocaleString()} pts / ₦${bonuses.standard.toLocaleString()}), Premium (${bonuses.premium.toLocaleString()} pts / ₦${bonuses.premium.toLocaleString()}), or Premium Pro (${bonuses.premiumPro.toLocaleString()} pts / ₦${bonuses.premiumPro.toLocaleString()}).`,
    },
    {
      q: 'When can I withdraw my earnings?',
      a: `You can request a payout anytime your balance reaches the minimum withdrawal threshold (${bonuses.minPayout.toLocaleString()} DOIK POINT / ₦${bonuses.minPayout.toLocaleString()}).`,
    },
    {
      q: 'How do payouts get sent to me?',
      a: 'Payouts are transferred directly to your Nigerian bank account via Paystack or direct bank transfer upon admin approval.',
    },
    {
      q: 'What if a tailor is still on the 14-day free trial?',
      a: `They will appear under your Referred Tailors list as "On 14-day trial". Once their trial ends and they renew into an annual plan, your account automatically receives +${bonuses.basic.toLocaleString()} to +${bonuses.premiumPro.toLocaleString()} DOIK POINT depending on their plan.`,
    },
  ];
}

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

  const supportContactsQuery = useQuery({
    queryKey: ['support-contacts'],
    queryFn: () => repo.system.listSupportContacts(),
  });

  const [tab, setTab] = useState<TabKey>('referrals');
  const [copied, setCopied] = useState(false);

  // Payout form state
  const [pointsRequested, setPointsRequested] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [cryptoWalletAddress, setCryptoWalletAddress] = useState('');
  const [payoutNote, setPayoutNote] = useState('');

  // Settings & Profile form state
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [state, setState] = useState('Lagos');
  const [town, setTown] = useState('');

  useEffect(() => {
    if (!profile.data) return;
    setFullName(profile.data.fullName);
    setPhoneNumber(profile.data.phoneNumber || '');
    setCountry(profile.data.country || 'Nigeria');
    setState(profile.data.state || 'Lagos');
    setTown(profile.data.town || '');
    setBankName((prev) => prev || profile.data.bankName || '');
    setAccountNumber((prev) => prev || profile.data.accountNumber || '');
    setAccountName((prev) => prev || profile.data.accountName || profile.data.fullName);
    setCryptoWalletAddress((prev) => prev || profile.data.cryptoWalletAddress || '');
  }, [profile.data]);

  const minPayout = sysConfig.data?.minPayoutPoints ?? 2000;
  const basicBonus = referralBonusForPlan('basic', sysConfig.data);
  const standardBonus = referralBonusForPlan('standard', sysConfig.data);
  const premiumBonus = referralBonusForPlan('premium', sysConfig.data);
  const premiumProBonus = referralBonusForPlan('premium_pro', sysConfig.data);
  const marketerFaq = buildMarketerFaq({
    basic: basicBonus,
    standard: standardBonus,
    premium: premiumBonus,
    premiumPro: premiumProBonus,
    minPayout,
  });
  const mkt = profile.data;
  const refList = referrals.data ?? [];
  const payoutList = payouts.data ?? [];
  const subscribedCount = refList.filter((r) => r.status === 'subscribed').length;
  const trialCount = refList.filter((r) => r.status === 'trial').length;
  const totalPaidNgn = payoutList
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.amountNgn, 0);

  const globalSupportWhatsApp =
    sysConfig.data?.supportWhatsAppNumber || '+2348031234567';
  const supportContacts = supportContactsQuery.data ?? [];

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
    const msg = `Hello! Keep all your customer measurements, job due dates, payments, and daily cash book in one app with DIOKS FashionSuite. Use my referral code ${mkt.referralCode} when registering:`;
    openExternalUrl(`https://wa.me/?text=${encodeURIComponent(msg)}`);
  }

  function chatWithSupport(num?: string) {
    const target = num || globalSupportWhatsApp;
    const url = whatsappUrl(target, `Hello DIOKS Support, I am marketer ${mkt?.fullName} (Code: ${mkt?.referralCode}).`);
    if (url) openExternalUrl(url);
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
    if (pts > (mkt?.doikPoints ?? 0)) {
      toast.show({
        message: `You only have ${(mkt?.doikPoints ?? 0).toLocaleString()} DOIK POINT available.`,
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
      toast.show({ message: 'Please enter your full name.', tone: 'danger' });
      return;
    }
    if (phoneNumber.trim().length < 7) {
      toast.show({ message: 'Please enter a valid phone number.', tone: 'danger' });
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
        onSuccess: () => toast.show({ message: 'Profile & default bank details saved.', tone: 'success' }),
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
      <Screen contentStyle={{ paddingTop: spacing.lg, gap: spacing.md }}>
        <SkeletonList rows={4} />
      </Screen>
    );
  }

  if (!mkt) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.lg, gap: spacing.md }}>
        <Card style={{ gap: spacing.md }}>
          <AppText variant="h2">Marketer account not found</AppText>
          <Button
            label="Sign out"
            variant="secondary"
            onPress={() => void signOut().then(() => navigate('/login', { replace: true }))}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.md }} bottomPadding={spacing.massive}>
        {/* Top Header Card */}
        <Card
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
              <span
                style={{
                  backgroundColor: colors.primaryTint,
                  color: colors.primaryDeep,
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: radius.xs,
                  letterSpacing: '0.04em',
                }}
              >
                MARKETER PORTAL
              </span>
              <AppText variant="caption" color={colors.inkMuted}>
                {formatStudioLocation(mkt)}
              </AppText>
            </div>
            <AppText variant="h2">{mkt.fullName}</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {mkt.email} · {mkt.phoneNumber || 'No phone set'}
            </AppText>
          </div>

          <Button
            label="Sign out"
            variant="ghost"
            fullWidth={false}
            onPress={() => void signOut().then(() => navigate('/login', { replace: true }))}
          />
        </Card>

        {/* Prominent Navigation Tabs (Always Visible Near Top) */}
        <div
          role="tablist"
          aria-label="Marketer portal navigation"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: spacing.xs,
            backgroundColor: colors.surfaceMuted,
            padding: 4,
            borderRadius: radius.md,
            border: `1px solid ${colors.border}`,
          }}
        >
          {[
            {
              key: 'referrals',
              label: 'Referrals',
              badge: `${refList.length}`,
              icon: <CustomersIcon size={18} color={tab === 'referrals' ? colors.primaryDeep : colors.inkMuted} />,
            },
            {
              key: 'payouts',
              label: 'Payouts',
              badge: `₦${mkt.doikPoints.toLocaleString()}`,
              icon: <WalletIcon size={18} color={tab === 'payouts' ? colors.primaryDeep : colors.inkMuted} />,
            },
            {
              key: 'settings',
              label: 'Settings',
              badge: 'Bank',
              icon: <SettingsIcon size={18} color={tab === 'settings' ? colors.primaryDeep : colors.inkMuted} />,
            },
            {
              key: 'support',
              label: 'Support',
              badge: 'Help',
              icon: <HelpIcon size={18} color={tab === 'support' ? colors.primaryDeep : colors.inkMuted} />,
            },
          ].map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key as TabKey)}
                style={{
                  minHeight: 52,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  padding: '6px 4px',
                  borderRadius: radius.sm,
                  backgroundColor: active ? colors.surface : 'transparent',
                  border: active ? `1.5px solid ${colors.primary}` : '1.5px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: active ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {item.icon}
                  <AppText
                    variant="caption"
                    weight={active ? 'bold' : 'medium'}
                    color={active ? colors.primaryDeep : colors.ink}
                  >
                    {item.label}
                  </AppText>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: active ? colors.primary : colors.inkSubtle,
                    lineHeight: 1,
                  }}
                >
                  {item.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* ----------------- TAB 1: REFERRALS ----------------- */}
        {tab === 'referrals' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            {/* Referral Code Action Card */}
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
                  <AppText variant="caption" color={colors.primaryDeep} weight="bold">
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
                    Earn by plan: Basic {basicBonus.toLocaleString()} · Standard {standardBonus.toLocaleString()} ·
                    Premium {premiumBonus.toLocaleString()} · Premium Pro {premiumProBonus.toLocaleString()} DOIK POINT
                    (1 pt = ₦1).
                  </AppText>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.sm }}>
                  <Button
                    label={copied ? 'Copied!' : 'Copy code'}
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => void copyCode()}
                  />
                  <Button
                    label="Share on WhatsApp"
                    variant="whatsapp"
                    fullWidth={false}
                    icon={<ShareIcon size={16} color={colors.white} />}
                    onPress={shareOnWhatsApp}
                  />
                </div>
              </div>
            </Card>

            {/* Quick KPI Overview */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: spacing.sm,
              }}
            >
              <Card style={{ gap: spacing.xxs }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Available balance
                </AppText>
                <AppText variant="h2" tabular color={colors.primary}>
                  {mkt.doikPoints.toLocaleString()} DOIK POINT
                </AppText>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="caption" tabular color={colors.inkSubtle}>
                    Value: ₦{mkt.doikPoints.toLocaleString()}
                  </AppText>
                  <button
                    type="button"
                    onClick={() => setTab('payouts')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: colors.primary,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Withdraw →
                  </button>
                </div>
              </Card>

              <Card style={{ gap: spacing.xxs }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Subscribed studios
                </AppText>
                <AppText variant="h2" tabular color={colors.success}>
                  {subscribedCount}
                </AppText>
                <AppText variant="caption" tabular color={colors.inkSubtle}>
                  {trialCount} currently on 14-day trial
                </AppText>
              </Card>

              <Card style={{ gap: spacing.xxs }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Total cash paid out
                </AppText>
                <AppText variant="h2" tabular>
                  ₦{totalPaidNgn.toLocaleString()}
                </AppText>
                <AppText variant="caption" color={colors.inkSubtle}>
                  Min withdrawal: {minPayout.toLocaleString()} pts
                </AppText>
              </Card>
            </div>

            {/* Referred Tailors List */}
            <Card style={{ gap: spacing.md }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText variant="h3">Referred Studios History ({refList.length})</AppText>
                <AppText variant="caption" tabular color={colors.inkMuted}>
                  {subscribedCount} subscribed · {trialCount} in trial
                </AppText>
              </div>

              {refList.length === 0 ? (
                <div style={{ padding: spacing.md, textAlign: 'center' }}>
                  <AppText variant="body" color={colors.inkMuted}>
                    No tailor studios have registered with your code ({mkt.referralCode}) yet.
                  </AppText>
                  <div style={{ marginTop: spacing.sm }}>
                    <Button label="Share on WhatsApp" variant="whatsapp" onPress={shareOnWhatsApp} />
                  </div>
                </div>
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
                        <AppText variant="label" weight="semiBold">
                          {ref.inviteeBusinessName}
                        </AppText>
                        <AppText variant="caption" color={colors.inkMuted}>
                          {ref.inviteeLocation || 'Location not set'} · Joined {formatLongDate(ref.joinedAt)}
                        </AppText>
                      </div>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          padding: '4px 8px',
                          borderRadius: radius.xs,
                          backgroundColor: ref.status === 'subscribed' ? colors.successSoft : colors.warningSoft,
                          color: ref.status === 'subscribed' ? colors.success : colors.warning,
                        }}
                      >
                        {ref.status === 'subscribed'
                          ? `${ref.subscribedPlan ? `${PLAN_NAMES[ref.subscribedPlan]} · ` : ''}+${(ref.pointsAwarded ?? basicBonus).toLocaleString()} DOIK POINT`
                          : 'On 14-day trial'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ) : null}

        {/* ----------------- TAB 2: PAYOUTS ----------------- */}
        {tab === 'payouts' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            {/* Balance Overview */}
            <Card
              texture
              style={{
                backgroundColor: colors.primaryTint,
                borderColor: colors.primarySoft,
                gap: spacing.sm,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText variant="caption" color={colors.primaryDeep} weight="bold">
                  AVAILABLE WITHDRAWAL BALANCE
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  1 DOIK POINT = ₦1
                </AppText>
              </div>
              <AppText variant="display" tabular color={colors.primaryDeep}>
                ₦{mkt.doikPoints.toLocaleString()}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Minimum withdrawal threshold is {minPayout.toLocaleString()} DOIK POINT (₦{minPayout.toLocaleString()}).
              </AppText>
            </Card>

            {/* Request Payout Form */}
            <Card style={{ gap: spacing.md }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="h3">Request Bank Payout</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Approved requests are disbursed directly to your bank account via Paystack transfer.
                </AppText>
              </div>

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
                  placeholder={String(Math.max(minPayout, mkt.doikPoints))}
                  helper={`Cash payout: ₦${(Number(pointsRequested) || 0).toLocaleString()}`}
                />
                <TextField
                  label="Destination Bank Name"
                  value={bankName}
                  onChangeText={setBankName}
                  placeholder="e.g. GTBank, Access, Zenith, Kuda"
                />
                <TextField
                  label="Account Number (NUBAN)"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  keyboardType="number-pad"
                  placeholder="0123456789"
                />
                <TextField
                  label="Account Name"
                  value={accountName}
                  onChangeText={setAccountName}
                  placeholder={mkt.fullName}
                />
              </div>

              <TextField
                label="Crypto wallet address (optional)"
                value={cryptoWalletAddress}
                onChangeText={setCryptoWalletAddress}
                placeholder="0x... or Solana wallet (optional)"
              />

              <TextField
                label="Note to Admin (optional)"
                value={payoutNote}
                onChangeText={setPayoutNote}
                placeholder="e.g. March referral batch"
              />

              <Button
                label={`Submit Payout Request (₦${(Number(pointsRequested) || 0).toLocaleString()})`}
                onPress={handleRequestPayout}
                loading={requestPayout.isPending}
                disabled={mkt.doikPoints < minPayout}
              />

              {mkt.doikPoints < minPayout ? (
                <AppText variant="caption" color={colors.danger}>
                  You need at least {minPayout.toLocaleString()} DOIK POINT before requesting a payout.
                </AppText>
              ) : null}
            </Card>

            {/* Payout History */}
            <Card style={{ gap: spacing.md }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText variant="h3">Payout History ({payoutList.length})</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Total Paid: ₦{totalPaidNgn.toLocaleString()}
                </AppText>
              </div>

              {payoutList.length === 0 ? (
                <AppText variant="body" color={colors.inkMuted}>
                  No payout requests submitted yet.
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
                          alignItems: 'flex-start',
                          gap: spacing.sm,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <AppText variant="label" tabular weight="bold">
                            ₦{item.amountNgn.toLocaleString()} ({item.pointsRequested.toLocaleString()} DOIK POINT)
                          </AppText>
                          <AppText variant="caption" color={colors.inkMuted}>
                            {item.bankName} · {item.accountNumber} ({item.accountName})
                          </AppText>
                          <AppText variant="caption" color={colors.inkSubtle}>
                            Requested {formatLongDate(item.requestedAt)}
                            {item.paystackReference ? ` · Ref: ${item.paystackReference}` : ''}
                          </AppText>
                          {item.note ? (
                            <AppText variant="caption" color={colors.inkMuted}>
                              Note: {item.note}
                            </AppText>
                          ) : null}
                        </div>

                        <span
                          style={{
                            paddingLeft: spacing.sm,
                            paddingRight: spacing.sm,
                            paddingTop: 4,
                            paddingBottom: 4,
                            borderRadius: radius.sm,
                            backgroundColor: meta.bg,
                            color: meta.fg,
                            fontSize: 12,
                            fontWeight: 700,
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

        {/* ----------------- TAB 3: SETTINGS & BANK ----------------- */}
        {tab === 'settings' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            <Card style={{ gap: spacing.md }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="h3">Marketer Profile &amp; Contact Info</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Update your display name, phone/WhatsApp number, and home base.
                </AppText>
              </div>

              <TextField label="Full name" value={fullName} onChangeText={setFullName} />
              <TextField
                label="WhatsApp / Phone number (for admin contact & support)"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                placeholder="+2348012345678"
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
            </Card>

            <Card style={{ gap: spacing.md }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="h3">Default Payout Bank Account</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Save your bank details once so you don’t have to type them on every payout request.
                </AppText>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: spacing.md,
                }}
              >
                <TextField
                  label="Default bank name"
                  value={bankName}
                  onChangeText={setBankName}
                  placeholder="e.g. GTBank, Access Bank"
                />
                <TextField
                  label="Account number (NUBAN)"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  keyboardType="number-pad"
                  placeholder="0123456789"
                />
                <TextField
                  label="Account name"
                  value={accountName}
                  onChangeText={setAccountName}
                  placeholder="Full name on account"
                />
              </div>

              <TextField
                label="Crypto wallet address (optional)"
                value={cryptoWalletAddress}
                onChangeText={setCryptoWalletAddress}
                placeholder="0x... or Solana wallet address"
              />

              <Button
                label="Save Settings & Bank Details"
                onPress={handleSaveProfile}
                loading={updateProfile.isPending}
              />
            </Card>
          </div>
        ) : null}

        {/* ----------------- TAB 4: SUPPORT & HELP ----------------- */}
        {tab === 'support' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            <Card style={{ gap: spacing.md }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="h3">Direct WhatsApp Support</AppText>
                <AppText variant="body" color={colors.inkMuted}>
                  Questions about your referral commissions, payments, or marketing materials? Chat directly with DIOKS support staff.
                </AppText>
              </div>

              <Button
                label="Chat with Support Desk on WhatsApp"
                variant="whatsapp"
                icon={<MessageCircleIcon size={20} color={colors.white} />}
                onPress={() => chatWithSupport(globalSupportWhatsApp)}
              />

              {supportContacts.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, paddingTop: spacing.xs }}>
                  <AppText variant="label" weight="bold">
                    Active Support Specialists:
                  </AppText>
                  {supportContacts.map((contact) => (
                    <div
                      key={contact.id}
                      style={{
                        padding: spacing.sm,
                        borderRadius: radius.sm,
                        backgroundColor: colors.surfaceMuted,
                        border: `1px solid ${colors.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: spacing.sm,
                      }}
                    >
                      <div>
                        <AppText variant="label">{contact.fullName}</AppText>
                        <AppText variant="caption" color={colors.inkMuted}>
                          {contact.roleTitle || 'Support Staff'} · {contact.whatsappNumber || globalSupportWhatsApp}
                        </AppText>
                      </div>
                      <Button
                        label="Chat"
                        variant="secondary"
                        fullWidth={false}
                        onPress={() => chatWithSupport(contact.whatsappNumber)}
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>

            <Card style={{ gap: spacing.md }}>
              <AppText variant="h3">Marketer Commission FAQ</AppText>
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                {marketerFaq.map((item) => (
                  <div
                    key={item.q}
                    style={{
                      padding: spacing.md,
                      borderRadius: radius.sm,
                      backgroundColor: colors.surfaceMuted,
                      border: `1px solid ${colors.border}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <AppText variant="label" weight="bold">
                      {item.q}
                    </AppText>
                    <AppText variant="body" color={colors.inkMuted}>
                      {item.a}
                    </AppText>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        ) : null}
    </Screen>
  );
}
