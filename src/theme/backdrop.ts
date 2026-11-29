/**
 * The app's standing backdrop — a deep "forest dusk" sky, the same structure as
 * the client's paywall reference (a five-stop vertical gradient with a soft
 * glow), re-tinted toward the logo green so the emblem and tab bar still belong
 * to it. Switch `sky` to `nightSky` for the reference's indigo version.
 *
 * Every stop is a hex colour plus an explicit opacity: native SVG drops alpha
 * written inside a colour string (see the `wash` comment).
 */
export const appBackdrop = {
  /** Forest dusk — deep pine at the top, lifting to a faint green haze. */
  sky: [
    { offset: '0', color: '#0A140E', opacity: 1 },
    { offset: '0.38', color: '#102118', opacity: 1 },
    { offset: '0.68', color: '#16301F', opacity: 1 },
    { offset: '0.86', color: '#1D3C28', opacity: 1 },
    { offset: '1', color: '#24472F', opacity: 1 },
  ],
  /** The reference's indigo night sky, kept for a one-line comparison. */
  nightSky: [
    { offset: '0', color: '#0A0C26', opacity: 1 },
    { offset: '0.36', color: '#121642', opacity: 1 },
    { offset: '0.62', color: '#2B3278', opacity: 1 },
    { offset: '0.84', color: '#8A94E0', opacity: 1 },
    { offset: '1', color: '#DCE1FA', opacity: 1 },
  ],
  /** Soft light source, top-right, like the reference's cosmic glow. */
  glow: { color: '#39A16B', opacity: 0.22 },
  nightGlow: { color: '#6366F1', opacity: 0.22 },
  /** A dark strip behind the status bar so its icons stay legible. */
  statusVeil: { color: '#070D09', opacity: 0.55 },
} as const;

/**
 * Text and hairlines for content that sits **directly on the backdrop**.
 * Card content keeps `ink`/`inkMuted` — cards stay white on purpose, exactly
 * like the reference's plan cards.
 */
export const onCanvas = {
  strong: '#F3F7F2',
  muted: 'rgba(243, 247, 242, 0.78)',
  subtle: 'rgba(243, 247, 242, 0.58)',
  /** Links and small actions that sit on the backdrop (green would disappear). */
  accent: '#8FE0AE',
  hairline: 'rgba(255, 255, 255, 0.16)',
  glass: 'rgba(255, 255, 255, 0.10)',
} as const;
