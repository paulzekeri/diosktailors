import type { CSSProperties } from 'react';

/**
 * DIOKS FashionSuite design tokens — dual-theme (Light ivory & Dark #0E212B midnight slate-teal).
 * `colors.*` resolves to CSS custom properties declared in `src/index.css` so every
 * component, chart, SVG schematic, and surface responds immediately to `.dark` on `<html>`.
 */
export const LIGHT_COLORS = {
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
  primarySolid: '#0C7A1B',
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
  dangerSolid: '#B3261E',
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

  // presence & feedback
  online: '#32D74B',
  toastBg: '#141A15',
  toastSuccess: '#1F7A5C',
} as const;

export const DARK_COLORS: Record<keyof typeof LIGHT_COLORS, string> = {
  // surfaces — midnight oceanic slate-teal (#0E212B), never pure black
  canvas: '#0E212B',
  backdrop: '#08141B',
  surface: '#132B38',
  surfaceMuted: '#163140',
  border: '#214254',
  borderStrong: '#2E586E',
  frameBorder: '#254A5E',
  hairline: '#1B3746',
  highlight: '#24495C',
  canvasDeep: '#0A1921',
  surfaceRaised: '#183544',
  surfaceWell: '#0B1B24',
  sage: '#143331',

  // text
  ink: '#F3F7F9',
  inkMuted: '#A3B7C3',
  inkSubtle: '#8299A6',
  white: '#FFFFFF',

  // brand — accessible emerald on #0E212B + deep green on solid CTAs
  primary: '#27B853',
  primarySolid: '#138234',
  primaryPressed: '#0F6D2B',
  primaryDeep: '#9AE8B0',
  primarySoft: '#163F36',
  primaryTint: '#12322F',
  gold: '#E0BA6D',
  goldSoft: '#2D291E',

  // semantic
  success: '#45C897',
  successSoft: '#123833',
  warning: '#EBAE4D',
  warningSoft: '#31271A',
  danger: '#F2766F',
  dangerSolid: '#C6332A',
  dangerSoft: '#3A1E24',
  info: '#73ABFA',
  infoSoft: '#162E4A',
  violet: '#A89CF7',
  violetSoft: '#232347',

  // third party brand use only
  whatsapp: '#25D366',
  whatsappDeep: '#148F7E',

  // skeleton shimmer
  skeleton: '#173240',
  skeletonHighlight: '#204354',

  // presence & feedback
  online: '#32D74B',
  toastBg: '#1B3C4E',
  toastSuccess: '#187556',
};

export const colors = {
  canvas: 'var(--dioks-canvas)',
  backdrop: 'var(--dioks-backdrop)',
  surface: 'var(--dioks-surface)',
  surfaceMuted: 'var(--dioks-surface-muted)',
  border: 'var(--dioks-border)',
  borderStrong: 'var(--dioks-border-strong)',
  frameBorder: 'var(--dioks-frame-border)',
  hairline: 'var(--dioks-hairline)',
  highlight: 'var(--dioks-highlight)',
  canvasDeep: 'var(--dioks-canvas-deep)',
  surfaceRaised: 'var(--dioks-surface-raised)',
  surfaceWell: 'var(--dioks-surface-well)',
  sage: 'var(--dioks-sage)',

  ink: 'var(--dioks-ink)',
  inkMuted: 'var(--dioks-ink-muted)',
  inkSubtle: 'var(--dioks-ink-subtle)',
  white: 'var(--dioks-white)',

  primary: 'var(--dioks-primary)',
  primarySolid: 'var(--dioks-primary-solid)',
  primaryPressed: 'var(--dioks-primary-pressed)',
  primaryDeep: 'var(--dioks-primary-deep)',
  primarySoft: 'var(--dioks-primary-soft)',
  primaryTint: 'var(--dioks-primary-tint)',
  gold: 'var(--dioks-gold)',
  goldSoft: 'var(--dioks-gold-soft)',

  success: 'var(--dioks-success)',
  successSoft: 'var(--dioks-success-soft)',
  warning: 'var(--dioks-warning)',
  warningSoft: 'var(--dioks-warning-soft)',
  danger: 'var(--dioks-danger)',
  dangerSolid: 'var(--dioks-danger-solid)',
  dangerSoft: 'var(--dioks-danger-soft)',
  info: 'var(--dioks-info)',
  infoSoft: 'var(--dioks-info-soft)',
  violet: 'var(--dioks-violet)',
  violetSoft: 'var(--dioks-violet-soft)',

  whatsapp: 'var(--dioks-whatsapp)',
  whatsappDeep: 'var(--dioks-whatsapp-deep)',

  skeleton: 'var(--dioks-skeleton)',
  skeletonHighlight: 'var(--dioks-skeleton-highlight)',

  online: 'var(--dioks-online)',
  toastBg: 'var(--dioks-toast-bg)',
  toastSuccess: 'var(--dioks-toast-success)',
} as const;

export type ColorToken = keyof typeof colors;

export const tabBarTheme = {
  background: 'var(--dioks-tab-bar-bg)',
  activePill: colors.primarySolid,
  activeTint: 'var(--dioks-tab-active-tint)',
  inactiveTint: 'var(--dioks-tab-inactive-tint)',
  border: 'var(--dioks-tab-bar-border)',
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
  e1: { boxShadow: 'var(--dioks-shadow-e1)' },
  e2: { boxShadow: 'var(--dioks-shadow-e2)' },
  e3: { boxShadow: 'var(--dioks-shadow-e3)' },
  ambient: { boxShadow: 'var(--dioks-shadow-ambient)' },
  brand: { boxShadow: 'var(--dioks-shadow-brand)' },
  brandSoft: { boxShadow: 'var(--dioks-shadow-brand-soft)' },
  focus: { boxShadow: 'var(--dioks-shadow-focus)' },
  top: { boxShadow: 'var(--dioks-shadow-top)' },
};

/** Derive a translucent colour from any CSS token variable or hex string. */
export function alpha(color: string, opacity: number) {
  const varMatch = /^var\((--dioks-[a-z0-9-]+)(?:,\s*([^)]+))?\)$/i.exec(color.trim());
  if (varMatch) {
    return `rgba(var(${varMatch[1]}-rgb), ${opacity})`;
  }
  const value = color.replace('#', '');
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
