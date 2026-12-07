import type { CSSProperties } from 'react';

/**
 * DIOKS FashionSuite design tokens — light theme (V1).
 * Source of truth: DIOKS_FashionSuite_Design_and_Dev_Plan.md §4.2–4.4
 */
export const colors = {
  // surfaces — warm tailoring ivory
  canvas: '#F8F7F2',
  backdrop: '#E7E6DF',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F2EA',
  border: '#ECEBE4',
  borderStrong: '#DCDAD0',
  frameBorder: '#E2E0D5',
  hairline: '#F0EFE8',
  highlight: '#FFFFFF',
  canvasDeep: '#F1EFE6',
  surfaceRaised: '#FAF9F5',
  surfaceWell: '#FBFBF6',
  sage: '#E6ECE4',

  // text
  ink: '#141A15',
  inkMuted: '#4A554C',
  inkSubtle: '#5F6A60',
  white: '#FFFFFF',

  // brand — DIOKS logo green + forest ink
  primary: '#0C7A1B',
  primaryPressed: '#096315',
  primaryDeep: '#16301B',
  primarySoft: '#E5F3E6',
  primaryTint: '#F1F8F1',
  gold: '#C8A15A',
  goldSoft: '#FBF5E8',

  // semantic
  success: '#1F7A5C',
  successSoft: '#E8F3EE',
  warning: '#8F540B',
  warningSoft: '#FBF0E2',
  danger: '#B3261E',
  dangerSoft: '#FCECEA',
  info: '#2F5DA8',
  infoSoft: '#EAF0FA',
  violet: '#4B3FA0',
  violetSoft: '#EFEDFA',

  // third party brand use only
  whatsapp: '#25D366',
  whatsappDeep: '#128C7E',

  // skeleton shimmer
  skeleton: '#EDEAE1',
  skeletonHighlight: '#F7F5EE',

  // presence
  online: '#32D74B',
} as const;

export type ColorToken = keyof typeof colors;

export const tabBarTheme = {
  background: colors.primaryDeep,
  activePill: colors.primary,
  activeTint: colors.canvas,
  inactiveTint: 'rgba(248, 247, 242, 0.66)',
} as const;

export const texture = {
  color: colors.primary,
  opacity: 0.045,
  spacing: 7,
} as const;

export type ProjectStatus = 'pending' | 'in_progress' | 'completed' | 'delivered' | 'archived' | 'overdue';

export const statusTheme: Record<ProjectStatus, { label: string; fg: string; bg: string }> = {
  pending: { label: 'Pending', fg: colors.warning, bg: colors.warningSoft },
  in_progress: { label: 'In progress', fg: colors.info, bg: colors.infoSoft },
  completed: { label: 'Completed', fg: colors.success, bg: colors.successSoft },
  delivered: { label: 'Delivered', fg: colors.violet, bg: colors.violetSoft },
  archived: { label: 'Archived', fg: colors.inkMuted, bg: colors.surfaceMuted },
  overdue: { label: 'Overdue', fg: colors.danger, bg: colors.dangerSoft },
};

/** 4-point spacing scale. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  massive: 48,
} as const;

export const radius = {
  xs: 8,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  frame: 28,
  full: 999,
} as const;

export type TextVariant = 'display' | 'h1' | 'h2' | 'h3' | 'bodyLg' | 'body' | 'label' | 'caption' | 'micro';

export const typography: Record<TextVariant, CSSProperties> = {
  display: { fontSize: 34, lineHeight: '40px', letterSpacing: -0.5 },
  h1: { fontSize: 28, lineHeight: '34px', letterSpacing: -0.3 },
  h2: { fontSize: 22, lineHeight: '28px' },
  h3: { fontSize: 18, lineHeight: '24px' },
  bodyLg: { fontSize: 16, lineHeight: '24px' },
  body: { fontSize: 15, lineHeight: '22px' },
  label: { fontSize: 13, lineHeight: '18px' },
  caption: { fontSize: 12, lineHeight: '16px' },
  micro: { fontSize: 11, lineHeight: '14px', letterSpacing: 0.4, textTransform: 'uppercase' },
};

export const fontFamily = {
  regular: "'Plus Jakarta Sans', sans-serif",
  medium: "'Plus Jakarta Sans', sans-serif",
  semiBold: "'Plus Jakarta Sans', sans-serif",
  bold: "'Plus Jakarta Sans', sans-serif",
} as const;

export const fontWeights = {
  regular: 400,
  medium: 500,
  semiBold: 600,
  bold: 700,
} as const;

export type FontWeightToken = keyof typeof fontFamily;

export const variantFont: Record<TextVariant, FontWeightToken> = {
  display: 'bold',
  h1: 'bold',
  h2: 'semiBold',
  h3: 'semiBold',
  bodyLg: 'regular',
  body: 'regular',
  label: 'semiBold',
  caption: 'medium',
  micro: 'semiBold',
};

export const shadows: Record<
  'e0' | 'e1' | 'e2' | 'e3' | 'ambient' | 'brand' | 'brandSoft' | 'focus' | 'top',
  CSSProperties
> = {
  e0: {},
  e1: { boxShadow: '0 2px 12px rgba(20, 17, 15, 0.06)' },
  e2: { boxShadow: '0 8px 20px rgba(20, 17, 15, 0.10)' },
  e3: { boxShadow: '0 -4px 28px rgba(20, 17, 15, 0.18)' },
  ambient: { boxShadow: '0 10px 24px rgba(22, 48, 27, 0.08)' },
  brand: { boxShadow: '0 10px 18px rgba(12, 122, 27, 0.30)' },
  brandSoft: { boxShadow: '0 4px 12px rgba(12, 122, 27, 0.16)' },
  focus: { boxShadow: '0 0 0 3px rgba(12, 122, 27, 0.14)' },
  top: { boxShadow: '0 -4px 18px rgba(22, 48, 27, 0.10)' },
};

/** Derive a translucent colour from any hex token. */
export function alpha(hex: string, opacity: number) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((part) => part + part).join('') : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export interface WashStop {
  color: string;
  opacity: number;
}

const stop = (color: string, opacity: number): WashStop => ({ color, opacity });

export const wash = {
  screen: {
    top: stop(colors.primaryDeep, 0.045),
    mid: stop(colors.primaryDeep, 0.012),
    edge: stop(colors.canvas, 0),
  },
  hero: {
    top: stop(colors.primaryDeep, 0.06),
    mid: stop(colors.gold, 0.03),
    edge: stop(colors.canvas, 0),
  },
  glow: {
    center: stop(colors.primaryDeep, 0.16),
    mid: stop(colors.primaryDeep, 0.05),
    edge: stop(colors.primaryDeep, 0),
  },
  heroGlow: {
    center: stop(colors.gold, 0.08),
    edge: stop(colors.gold, 0),
  },
} as const;

export const layout = {
  maxWidth: 430,
  desktopBreakpoint: 480,
  frameMaxHeight: 932,
  gutter: 16,
  gutterSmall: 14,
  smallPhoneWidth: 360,
  headerHeight: 56,
  tabBarHeight: 64,
  rowHeight: 72,
  buttonHeight: 52,
  inputHeight: 52,
  touchTarget: 44,
} as const;

export const motion = { fast: 120, base: 180, slow: 240 } as const;
