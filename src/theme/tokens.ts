import type { TextStyle, ViewStyle } from 'react-native';

/**
 * DIOKS FashionSuite design tokens — light theme (V1).
 * Source of truth: DIOKS_FashionSuite_Design_and_Dev_Plan.md §4.2–4.4
 * Do not hard-code colours in screens; add a token here instead.
 */
export const colors = {
  // surfaces — warm tailoring ivory (client reference, 26 Nov 2026)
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

  // brand — DIOKS logo green + forest ink (client reference tokens)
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

/**
 * Bottom tab bar — forest ink surface, logo-green active pill, ivory tints.
 * Docked flush to the phone frame: the frame's own `overflow: hidden` + 28px
 * radius is what rounds the bar's bottom corners, so no radius is set here.
 */
export const tabBarTheme = {
  background: colors.primaryDeep,
  activePill: colors.primary,
  activeTint: colors.canvas,
  inactiveTint: 'rgba(248, 247, 242, 0.66)',
} as const;

/** Fine diagonal weave for paper-like surfaces. Very low contrast on purpose. */
export const texture = {
  color: colors.primary,
  /** Kept separate from the colour: native SVG drops alpha inside a colour string. */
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

export const typography: Record<TextVariant, TextStyle> = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  h1: { fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  h2: { fontSize: 22, lineHeight: 28 },
  h3: { fontSize: 18, lineHeight: 24 },
  bodyLg: { fontSize: 16, lineHeight: 24 },
  body: { fontSize: 15, lineHeight: 22 },
  label: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 16 },
  micro: { fontSize: 11, lineHeight: 14, letterSpacing: 0.4, textTransform: 'uppercase' },
};

export const fontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export type FontWeightToken = keyof typeof fontFamily;

/** Font family per type variant (avoids fontWeight + custom-family clashes on Android). */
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

/**
 * Elevation. `e0–e3` are the documented contract values (§4.3);
 * `ambient`, `brand`, `focus` and `top` are the layered depth tokens
 * that keep surfaces from reading flat. Shadows are tinted warm, never grey.
 */
export const shadows: Record<
  'e0' | 'e1' | 'e2' | 'e3' | 'ambient' | 'brand' | 'brandSoft' | 'focus' | 'top',
  ViewStyle
> = {
  e0: {},
  e1: {
    shadowColor: '#14110F',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  e2: {
    shadowColor: '#14110F',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  e3: {
    shadowColor: '#14110F',
    shadowOpacity: 0.18,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: -4 },
    elevation: 6,
  },
  /** Default resting depth for cards and list rows (reference `shadow-card`). */
  ambient: {
    shadowColor: '#16301B',
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  /** Primary actions and brand marks — the reference `shadow-cta` green glow. */
  brand: {
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  brandSoft: {
    shadowColor: colors.primary,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  /** Focus halo on inputs. */
  focus: {
    shadowColor: colors.primary,
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  /** Sticky chrome that floats above scrolling content. */
  top: {
    shadowColor: '#16301B',
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
};

/** Derive a translucent colour from any hex token (used for hairline tints). */
export function alpha(hex: string, opacity: number) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((part) => part + part).join('') : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/**
 * Ambience washes — decorative only, always behind content and never
 * carrying meaning. `screen` is the whisper used on every screen; `hero`
 * is the stronger blush for landing/auth; `glow` sits behind the desktop frame.
 *
 * Each stop is a hex colour plus an explicit opacity. Do **not** fold the alpha
 * into an `rgba()` string here: `react-native-svg` ignores it inside `stopColor`,
 * which turned every native screen solid forest green (web honoured it, so the
 * bug was invisible there). `Wash` passes these to `stopColor`/`stopOpacity`.
 */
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

/** The phone-only contract. Content never exceeds `maxWidth`. */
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
