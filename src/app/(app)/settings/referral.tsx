import { Stack, useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import { useBusiness, useReferrals } from '@/features/settings/queries';
import { copyText } from '@/lib/clipboard';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Screen 37 — the referral code, a WhatsApp invite and who joined.
 *
 * Credits are **not** in the MVP (descoped 14 Nov 2026): the balance card says so
 * plainly instead of showing a currency that can never move. The code, the share
 * sheet and the joined list are real.
 */
export default function ReferralScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const business = useBusiness();
  const referrals = useReferrals();

  const code = business.data?.referralCode ?? '—';
  const invite = `Hello! I run my tailoring work with DIOKS FashionSuite — measurements, jobs and delivery reminders in one place. Join with my code ${code}.`;
  const joined = referrals.data ?? [];

  async function copyCode() {
    const copied = await copyText(code);
    toast.show(
      copied
        ? { message: 'Referral code copied', tone: 'success' }
        : { message: 'Long-press the code to copy it on this device', duration: 6000 },
    );
  }

  function shareInvite() {
    void Linking.openURL(`https://wa.me/?text=${encodeURIComponent(invite)}`);
  }

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          onPress={() => goBack(router, '/settings')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">Refer &amp; earn</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Share your code with another tailor. They start on the same free trial you did.
          </AppText>
        </View>

        {business.isLoading ? (
          <SkeletonList rows={2} />
        ) : (
          <>
            <Card tone="brand" style={styles.codeCard} texture>
              <AppText variant="micro" color={colors.primary}>
                Your referral code
              </AppText>
              <AppText variant="display" weight="bold" selectable style={styles.code}>
                {code}
              </AppText>
              <View style={styles.codeActions}>
                <Button label="Share on WhatsApp" variant="whatsapp" onPress={shareInvite} />
                <Button label="Copy code" variant="secondary" onPress={() => void copyCode()} />
              </View>
              <AppText variant="caption" color={colors.inkMuted}>
                The code is also on your business card in Settings.
              </AppText>
            </Card>

            <Card style={styles.creditCard}>
              <AppText variant="micro" color={colors.inkSubtle}>
                Referral credit
              </AppText>
              <AppText variant="h2">₦0.00</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Referral credits are not part of this release — the feature was descoped on 14 November 2026 and
                returns in V1.1 only if funded. Inviting friends still works; nothing is owed either way.
              </AppText>
            </Card>

            <View style={styles.section}>
              <AppText variant="h3">Friends who joined</AppText>
              {referrals.isLoading ? (
                <SkeletonList rows={2} />
              ) : referrals.isError ? (
                <EmptyState
                  tone="error"
                  title="Could not load your invites"
                  actionLabel="Try again"
                  onAction={() => void referrals.refetch()}
                />
              ) : joined.length === 0 ? (
                <EmptyState
                  title="No one yet"
                  description="When a tailor signs up with your code, they appear here."
                  actionLabel="Share on WhatsApp"
                  onAction={shareInvite}
                />
              ) : (
                joined.map((referral) => (
                  <Card key={referral.id} style={styles.row}>
                    <View style={styles.rowCopy}>
                      <AppText variant="label">{referral.inviteeBusinessName}</AppText>
                      <AppText variant="caption" color={colors.inkMuted}>
                        Joined {formatShortDate(referral.joinedAt)}
                      </AppText>
                    </View>
                    <View style={styles.badge}>
                      <AppText variant="caption" weight="semiBold" color={colors.primary}>
                        {referral.status === 'subscribed' ? 'Subscribed' : 'On trial'}
                      </AppText>
                    </View>
                  </Card>
                ))
              )}
            </View>

            <Card style={styles.howCard}>
              <AppText variant="micro" color={colors.inkSubtle}>
                How it works
              </AppText>
              {[
                'Share your code with a tailor you trust.',
                'They enter it while creating their account.',
                'Their studio appears in this list — no expiry, no chasing.',
              ].map((step, index) => (
                <View key={step} style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      {index + 1}
                    </AppText>
                  </View>
                  <AppText variant="body" color={colors.inkMuted} style={styles.stepCopy}>
                    {step}
                  </AppText>
                </View>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  codeCard: { gap: spacing.sm },
  code: { letterSpacing: 1.5 },
  codeActions: { gap: spacing.sm, paddingTop: spacing.xs },
  creditCard: { gap: spacing.xs },
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64 },
  rowCopy: { flex: 1, gap: spacing.xxs },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
  },
  howCard: { gap: spacing.md },
  stepRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  stepCopy: { flex: 1 },
});
