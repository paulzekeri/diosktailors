import { useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';

import { DemoAccountsSection } from '@/components/auth/DemoAccountsSection';
import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { BrandMark } from '@/components/ui/BrandMark';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HeroBackdrop } from '@/components/ui/HeroBackdrop';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import {
  BoltFilledIcon,
  CalendarIcon,
  ChevronRightIcon,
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
import { alpha, colors, fontFamily, fontWeights, layout, radius, spacing } from '@/theme';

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
    body: 'Measured per garment. Take a gown once and it is there next season — no re-measuring from memory.',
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

const headlineStyle: CSSProperties = {
  fontFamily: fontFamily.bold,
  fontWeight: fontWeights.bold,
  fontSize: 33,
  lineHeight: '37px',
  letterSpacing: -0.8,
  color: colors.primaryDeep,
};

export function AboutPage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const login = () => navigate('/login');
  const startFree = () => navigate('/register');

  const menuRows: SettingsRow[] = [
    {
      key: 'login',
      label: 'Log in',
      hint: 'You already have a studio',
      onPress: () => {
        setMenuOpen(false);
        login();
      },
    },
    {
      key: 'register',
      label: 'Create an account',
      hint: 'Free for 14 days',
      onPress: () => {
        setMenuOpen(false);
        startFree();
      },
    },
    {
      key: 'demo-accounts',
      label: 'Test & demo accounts',
      hint: 'Basic, Standard, Premium, Marketer & Admin',
      onPress: () => {
        setMenuOpen(false);
        document.getElementById('test-accounts')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    },
  ];

  return (
    <Screen scroll padded={false} ambience="none" contentStyle={{ paddingTop: 0, paddingBottom: 0 }}>
      <div style={{ position: 'relative' }}>
        <HeroBackdrop height={355} />

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingLeft: 20,
            paddingRight: 20,
            paddingTop: spacing.xl,
          }}
        >
          <button
            type="button"
            aria-label="DIOKS FashionSuite"
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 11,
                backgroundColor: alpha(colors.surface, 0.9),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BrandMark size={36} elevated={false} />
            </div>
            <div>
              <AppText
                style={{
                  fontFamily: fontFamily.bold,
                  fontWeight: fontWeights.bold,
                  fontSize: 15,
                  lineHeight: '18px',
                  letterSpacing: -0.2,
                  color: colors.primaryDeep,
                  display: 'block',
                }}
              >
                DIOKS
              </AppText>
              <AppText
                style={{
                  fontFamily: fontFamily.regular,
                  fontWeight: fontWeights.regular,
                  fontSize: 13,
                  lineHeight: '16px',
                  marginTop: -1,
                  color: colors.inkMuted,
                  display: 'block',
                }}
              >
                FashionSuite
              </AppText>
            </div>
          </button>

          <button
            type="button"
            aria-label="Open menu"
            title="Log in or create an account"
            onClick={() => setMenuOpen(true)}
            style={{
              width: layout.touchTarget,
              height: layout.touchTarget,
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: -8,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <MenuIcon size={24} color={colors.primaryDeep} />
          </button>
        </div>

        <div style={{ position: 'relative', zIndex: 2, paddingLeft: 20, paddingRight: 20, paddingTop: 28, paddingBottom: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            <AppText style={headlineStyle}>Your measurement</AppText>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: 7, flexWrap: 'wrap' }}>
              <AppText style={headlineStyle}>book</AppText>
              <AppText style={{ ...headlineStyle, color: colors.primary, fontStyle: 'italic' }}>can’t</AppText>
              <AppText style={headlineStyle}>get lost.</AppText>
            </div>
          </div>

          <div
            style={{
              width: 56,
              height: 3,
              borderRadius: radius.full,
              backgroundColor: colors.primaryDeep,
              marginTop: 16,
              marginBottom: 16,
            }}
          />

          <AppText style={{ fontSize: 15, lineHeight: '23px', color: colors.inkMuted, maxWidth: 335, display: 'block' }}>
            Customer measurements, job details and WhatsApp follow-ups in one private place — on this device, and on
            the next one.
          </AppText>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: 20, paddingRight: 20, paddingTop: 8, gap: 12 }}>
        <Button
          pill
          size="lg"
          label="Start free for 14 days"
          icon={<RocketIcon size={22} color={colors.white} />}
          trailingIcon={<ChevronRightIcon size={16} color={colors.white} />}
          onPress={startFree}
        />
        <Button
          pill
          size="lg"
          variant="outline"
          label="Log in to your studio"
          trailingIcon={<ChevronRightIcon size={16} color={colors.primaryDeep} />}
          onPress={login}
          accessibilityHint="Sign in to an existing DIOKS studio or try a demo account"
        />
      </div>

      <div style={{ paddingLeft: 20, paddingRight: 20, paddingTop: 20, paddingBottom: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
          {TRUST.map((item, index) => (
            <div
              key={item.label}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingLeft: index > 0 ? 8 : 2,
                paddingRight: 2,
                borderLeft: index > 0 ? `1px solid ${colors.borderStrong}` : 'none',
              }}
            >
              <div style={{ width: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {item.icon}
              </div>
              <AppText
                style={{
                  flex: 1,
                  fontFamily: fontFamily.medium,
                  fontWeight: fontWeights.medium,
                  fontSize: 11,
                  lineHeight: '14px',
                  color: colors.primaryDeep,
                }}
              >
                {item.label}
              </AppText>
            </div>
          ))}
        </div>
      </div>

      <div style={{ paddingLeft: 20, paddingRight: 20 }}>
        <Card style={{ borderRadius: 24, padding: 20 }} elevated>
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 8,
              paddingBottom: 20,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 }}>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: radius.full,
                  backgroundColor: colors.sage,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <UserFilledIcon size={28} color={colors.primaryDeep} />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText
                  style={{
                    fontFamily: fontFamily.bold,
                    fontWeight: fontWeights.bold,
                    fontSize: 18,
                    lineHeight: '23px',
                    color: colors.ink,
                  }}
                >
                  Adaeze Okafor
                </AppText>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <CalendarIcon size={14} color={colors.inkMuted} />
                  <AppText style={{ fontSize: 12.5, lineHeight: '17px', color: colors.inkMuted }}>
                    Wedding gown • v3 • 12 Nov
                  </AppText>
                </div>
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingLeft: 12,
                paddingRight: 12,
                paddingTop: 4,
                paddingBottom: 4,
                borderRadius: radius.full,
                backgroundColor: colors.primarySoft,
                marginTop: 2,
              }}
            >
              <span style={{ width: 10, height: 10, borderRadius: radius.full, backgroundColor: colors.online }} />
              <AppText
                style={{
                  fontFamily: fontFamily.bold,
                  fontWeight: fontWeights.bold,
                  fontSize: 12,
                  lineHeight: '16px',
                  letterSpacing: 0.5,
                  color: colors.primaryDeep,
                }}
              >
                IN
              </AppText>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'stretch' }}>
            {SAMPLE.map((item, index) => (
              <div
                key={item.label}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  paddingLeft: 4,
                  paddingRight: 4,
                  borderLeft: index > 0 ? `1px solid ${colors.border}` : 'none',
                }}
              >
                <div style={{ height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                  {item.icon}
                </div>
                <AppText
                  numberOfLines={1}
                  style={{
                    fontFamily: fontFamily.medium,
                    fontWeight: fontWeights.medium,
                    fontSize: 11.5,
                    lineHeight: '15px',
                    color: colors.inkMuted,
                  }}
                >
                  {item.label}
                </AppText>
                <AppText
                  tabular
                  style={{
                    fontFamily: fontFamily.bold,
                    fontWeight: fontWeights.bold,
                    fontSize: 20,
                    lineHeight: '26px',
                    color: colors.ink,
                    marginTop: 2,
                  }}
                >
                  {item.value}
                </AppText>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div id="test-accounts" style={{ paddingLeft: 20, paddingRight: 20 }}>
        <DemoAccountsSection mode="signIn" marginTop={spacing.lg} />
      </div>

      <div style={{ paddingLeft: 20, paddingRight: 20, paddingTop: 16 }}>
        <Card
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            backgroundColor: colors.surfaceRaised,
            borderRadius: 24,
            padding: 16,
          }}
          onPress={() => navigate('/register')}
          accessibilityLabel="Built for the way tailors work — create an account"
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: radius.full,
              backgroundColor: colors.primaryDeep,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ScissorsIcon size={20} color={colors.white} />
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <AppText
              style={{
                fontFamily: fontFamily.bold,
                fontWeight: fontWeights.bold,
                fontSize: 15.5,
                lineHeight: '20px',
                color: colors.ink,
              }}
            >
              Built for the way tailors work
            </AppText>
            <AppText style={{ fontSize: 13, lineHeight: '18px', color: colors.inkMuted }}>
              Simple. Reliable. Always with you.
            </AppText>
          </div>
          <ChevronRightIcon size={16} color={colors.primaryDeep} />
        </Card>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: 20, paddingRight: 20, paddingTop: 28, gap: 20 }}>
        {BENEFITS.map((b) => (
          <div key={b.n} style={{ display: 'flex', flexDirection: 'row', gap: 12 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: radius.xs,
                backgroundColor: colors.primarySoft,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 2,
                flexShrink: 0,
              }}
            >
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                {b.n}
              </AppText>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <AppText variant="label">{b.title}</AppText>
              <AppText variant="body" color={colors.inkMuted}>
                {b.body}
              </AppText>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingLeft: 20,
          paddingRight: 20,
          paddingTop: 24,
          paddingBottom: spacing.xxl,
          gap: 4,
        }}
      >
        <AppText variant="caption" color={colors.inkSubtle} center>
          DIOKS TAILORS · Lagos, Nigeria
        </AppText>
        <AppText variant="caption" color={colors.inkSubtle} center>
          DIOKS FashionSuite
        </AppText>
      </div>

      <Sheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="DIOKS FashionSuite"
        subtitle="The measurement book your customers can trust."
        footer={
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            style={{
              minHeight: layout.touchTarget,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Close
            </AppText>
          </button>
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
