import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { BrandMark } from '@/components/ui/BrandMark';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HeroBackdrop } from '@/components/ui/HeroBackdrop';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { showDevTools } from '@/lib/dev';
import {
  BoltFilledIcon,
  CalendarIcon,
  ChevronRightIcon,
  EyeIcon,
  HipOutlineIcon,
  LockFilledIcon,
  MannequinIcon,
  MenuIcon,
  RocketIcon,
  RulerDiagonalIcon,
  ScissorsIcon,
  ShieldCheckFilledIcon,
  TapeRollIcon,
  UserFilledIcon,
} from '@/components/ui/icons';
import { alpha, colors, fontFamily, layout, radius, spacing } from '@/theme';

/** Icon + copy pairs straight from the client reference. */
const TRUST = [
  { label: 'Built for one-handed use', icon: <ShieldCheckFilledIcon size={21} color={colors.primary} /> },
  { label: 'Works offline', icon: <BoltFilledIcon size={19} color={colors.primary} /> },
  { label: 'Your customers stay private', icon: <LockFilledIcon size={19} color={colors.primary} /> },
];

const SAMPLE = [
  { label: 'Bust', value: '38', icon: <MannequinIcon size={28} color={colors.primary} /> },
  { label: 'Waist', value: '32½', icon: <TapeRollIcon size={28} color={colors.primary} /> },
  { label: 'Hip', value: '41', icon: <HipOutlineIcon size={28} color={colors.primary} /> },
  { label: 'Gown length', value: '58', icon: <RulerDiagonalIcon size={28} color={colors.primary} /> },
];

const BENEFITS = [
  {
    n: '01',
    title: 'Measure once, keep it forever',
    body: 'Measurements are versioned. Re-measure in six months and the old numbers are still there to compare.',
  },
  {
    n: '02',
    title: 'Jobs that never get forgotten',
    body: 'Every order is a project with a delivery date. Completed and delivered stay separate — nothing archives by accident.',
  },
  {
    n: '03',
    title: 'WhatsApp, one tap away',
    body: 'Open the customer’s chat with the message already written — from your own number, so it still feels personal.',
  },
];

/**
 * Screen 1 — landing, implemented to the client reference (`C:\diosktest`):
 * a blended hero photograph, the emblem + wordmark, the italic headline with its
 * rule, the two pill CTAs (icon slot · centred label · chevron slot), the trust
 * row, the measurement card with its four 28px glyphs, and the forest feature
 * card. Everything below the feature card (benefits, footer) is ours.
 */
export default function LandingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);

  const start = () => router.push('/(auth)/login');
  const gallery = () => router.push('/dev/gallery');

  const menuRows: SettingsRow[] = [
    {
      key: 'login',
      label: 'Log in',
      hint: 'You already have a studio',
      onPress: () => {
        setMenuOpen(false);
        start();
      },
    },
    {
      key: 'register',
      label: 'Create an account',
      hint: 'Free for 14 days',
      onPress: () => {
        setMenuOpen(false);
        router.push('/(auth)/register');
      },
    },
    ...(showDevTools
      ? [
          {
            key: 'gallery',
            label: 'Design system',
            hint: 'Every component and state',
            onPress: () => {
              setMenuOpen(false);
              gallery();
            },
          },
        ]
      : []),
  ];

  return (
    <Screen scroll padded={false} ambience="none" contentStyle={styles.content}>
      <View style={styles.hero}>
        <HeroBackdrop height={355} />

        <View style={[styles.header, { paddingTop: insets.top + spacing.xl }]}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="DIOKS FashionSuite"
            onPress={() => router.push('/')}
            style={styles.brandRow}
          >
            <View style={styles.logoBox}>
              <BrandMark size={36} elevated={false} />
            </View>
            <View>
              <AppText style={styles.brandName}>DIOKS</AppText>
              <AppText style={styles.brandSub}>FashionSuite</AppText>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            accessibilityHint="Log in, create an account or open the design system"
            onPress={() => setMenuOpen(true)}
            hitSlop={8}
            style={({ pressed }) => [styles.menuButton, pressed && styles.menuButtonPressed]}
          >
            <MenuIcon size={24} color={colors.primaryDeep} />
          </Pressable>
        </View>

        <View style={styles.heroCopy}>
          <View style={styles.headlineBlock}>
            <AppText style={styles.headline}>Your measurement</AppText>
            <View style={styles.headlineRow}>
              <AppText style={styles.headline}>book</AppText>
              <AppText style={[styles.headline, styles.headlineAccent]}>can’t</AppText>
              <AppText style={styles.headline}>get lost.</AppText>
            </View>
          </View>

          <View style={styles.rule} />

          <AppText style={styles.lede}>
            Customer measurements, job details and WhatsApp follow-ups in one private place — on this phone, and on
            the next one.
          </AppText>
        </View>
      </View>

      <View style={styles.ctaGroup}>
        <Button
          pill
          size="lg"
          label="Start free for 14 days"
          icon={<RocketIcon size={22} color={colors.white} />}
          trailingIcon={<ChevronRightIcon size={16} color={colors.white} />}
          onPress={start}
        />
        {showDevTools ? (
          <Button
            pill
            size="lg"
            variant="outline"
            label="View the design system"
            icon={<EyeIcon size={20} color={colors.primary} />}
            onPress={gallery}
            accessibilityHint="Opens the component gallery used for design review"
          />
        ) : null}
      </View>

      <View style={styles.trustSection}>
        <View style={styles.trustRow}>
          {TRUST.map((item, index) => (
            <View key={item.label} style={[styles.trustItem, index > 0 && styles.trustDivider]}>
              <View style={styles.trustIcon}>{item.icon}</View>
              <AppText style={styles.trustLabel}>{item.label}</AppText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.cardSection}>
        <Card style={styles.measurementCard} elevated>
          <View style={styles.cardHeader}>
            <View style={styles.cardIdentity}>
              <View style={styles.avatar}>
                <UserFilledIcon size={28} color={colors.primaryDeep} />
              </View>
              <View style={styles.identityCopy}>
                <AppText style={styles.customerName}>Adaeze Okafor</AppText>
                <View style={styles.metaRow}>
                  <CalendarIcon size={14} color={colors.inkMuted} />
                  <AppText style={styles.metaText}>Wedding gown • v3 • 12 Nov</AppText>
                </View>
              </View>
            </View>
            <View style={styles.unitPill}>
              <View style={styles.unitDot} />
              <AppText style={styles.unitLabel}>IN</AppText>
            </View>
          </View>

          <View style={styles.measureGrid}>
            {SAMPLE.map((item, index) => (
              <View key={item.label} style={[styles.measureCell, index > 0 && styles.measureDivider]}>
                <View style={styles.measureIcon}>{item.icon}</View>
                <AppText style={styles.measureLabel} numberOfLines={1}>
                  {item.label}
                </AppText>
                <AppText style={styles.measureValue}>{item.value}</AppText>
              </View>
            ))}
          </View>
        </Card>
      </View>

      <View style={styles.workSection}>
        <Card
          style={styles.workCard}
          onPress={() => router.push('/(auth)/register')}
          accessibilityLabel="Built for the way tailors work — create an account"
        >
          <View style={styles.workIcon}>
            <ScissorsIcon size={20} color={colors.white} />
          </View>
          <View style={styles.workCopy}>
            <AppText style={styles.workTitle}>Built for the way tailors work</AppText>
            <AppText style={styles.workSub}>Simple. Reliable. Always with you.</AppText>
          </View>
          <ChevronRightIcon size={16} color={colors.primaryDeep} />
        </Card>
      </View>

      <View style={styles.benefits}>
        {BENEFITS.map((b) => (
          <View key={b.n} style={styles.benefitRow}>
            <View style={styles.benefitBadge}>
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                {b.n}
              </AppText>
            </View>
            <View style={styles.benefitCopy}>
              <AppText variant="label">{b.title}</AppText>
              <AppText variant="body" color={colors.inkMuted}>
                {b.body}
              </AppText>
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <AppText variant="caption" color={colors.inkSubtle} center>
          DIOKS TAILORS · Lagos, Nigeria
        </AppText>
        <AppText variant="caption" color={colors.inkSubtle} center>
          Preview build · Phase 7 (mock data)
        </AppText>
      </View>

      <Sheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="DIOKS FashionSuite"
        subtitle="The measurement book your customers can trust."
        footer={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={() => setMenuOpen(false)}
            style={styles.sheetClose}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Close
            </AppText>
          </Pressable>
        }
      >
        <SettingsSection rows={menuRows} />
        <AppText variant="caption" color={colors.inkSubtle} center>
          DIOKS TAILORS · Lagos, Nigeria
        </AppText>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Screen applies no padding: the hero photo must reach the frame edges. */
  content: { paddingTop: 0, paddingBottom: 0 },

  hero: { position: 'relative' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 2,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: alpha(colors.surface, 0.9),
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    lineHeight: 18,
    letterSpacing: -0.2,
    color: colors.primaryDeep,
  },
  brandSub: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 16, marginTop: -1, color: colors.inkMuted },
  menuButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  menuButtonPressed: { backgroundColor: alpha(colors.primaryDeep, 0.06) },

  heroCopy: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 12, zIndex: 2 },
  headlineBlock: { gap: 0 },
  headlineRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  headline: {
    fontFamily: fontFamily.bold,
    fontSize: 33,
    lineHeight: 37,
    letterSpacing: -0.8,
    color: colors.primaryDeep,
  },
  headlineAccent: { color: colors.primary, fontStyle: 'italic' },
  rule: {
    width: 56,
    height: 3,
    borderRadius: radius.full,
    backgroundColor: colors.primaryDeep,
    marginVertical: 16,
  },
  lede: { fontSize: 15, lineHeight: 23, color: colors.inkMuted, maxWidth: 335 },

  ctaGroup: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },

  trustSection: { paddingHorizontal: 20, paddingVertical: 20 },
  trustRow: { flexDirection: 'row', alignItems: 'center' },
  trustItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  trustDivider: { borderLeftWidth: 1, borderLeftColor: colors.borderStrong, paddingLeft: 8 },
  trustIcon: { width: 24, alignItems: 'center', justifyContent: 'center' },
  trustLabel: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 11,
    lineHeight: 14,
    color: colors.primaryDeep,
  },

  cardSection: { paddingHorizontal: 20 },
  measurementCard: { borderRadius: 24, padding: 20 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 20,
  },
  cardIdentity: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityCopy: { flex: 1, gap: 2 },
  customerName: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    lineHeight: 23,
    color: colors.ink,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontFamily: fontFamily.regular, fontSize: 12.5, lineHeight: 17, color: colors.inkMuted },
  unitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    marginTop: 2,
  },
  unitDot: { width: 10, height: 10, borderRadius: radius.full, backgroundColor: colors.online },
  unitLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: colors.primaryDeep,
  },

  measureGrid: { flexDirection: 'row', alignItems: 'stretch' },
  measureCell: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  measureDivider: { borderLeftWidth: 1, borderLeftColor: colors.border },
  measureIcon: { height: 32, justifyContent: 'center', marginBottom: 6 },
  measureLabel: { fontFamily: fontFamily.medium, fontSize: 11.5, lineHeight: 15, color: colors.inkMuted },
  measureValue: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    color: colors.ink,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },

  workSection: { paddingHorizontal: 20, paddingTop: 16 },
  workCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 24,
    padding: 16,
  },
  workIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    backgroundColor: colors.primaryDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workCopy: { flex: 1, gap: 2 },
  workTitle: { fontFamily: fontFamily.bold, fontSize: 15.5, lineHeight: 20, color: colors.ink },
  workSub: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, color: colors.inkMuted },

  benefits: { paddingHorizontal: 20, paddingTop: 28, gap: 20 },
  benefitRow: { flexDirection: 'row', gap: 12 },
  benefitBadge: {
    width: 28,
    height: 28,
    borderRadius: radius.xs,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  benefitCopy: { flex: 1, gap: 2 },

  footer: { paddingHorizontal: 20, paddingTop: 24, gap: 4, alignItems: 'center' },
  sheetClose: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
