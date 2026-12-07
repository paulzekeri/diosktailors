import { useId, type CSSProperties } from 'react';

import { wash } from '@/theme';

type Variant = 'screen' | 'hero' | 'backdrop';

type Props = {
  /** `screen` whisper, `hero` blush for landing/auth, `backdrop` glow behind the desktop frame. */
  variant?: Variant;
  style?: CSSProperties;
};

/**
 * Decorative ambience that sits behind content (design contract §4.1 — the
 * atelier layer). Purely visual: no accessible nodes, no meaning, no events.
 */
export function Wash({ variant = 'screen', style }: Props) {
  const uid = `wash-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        ...style,
      }}
    >
      {variant === 'backdrop' ? <BackdropGlow id={uid} /> : <ScreenWash id={uid} hero={variant === 'hero'} />}
    </div>
  );
}

function ScreenWash({ id, hero }: { id: string; hero: boolean }) {
  const tones = hero ? wash.hero : wash.screen;

  return (
    <svg width="100%" height="100%" preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tones.top.color} stopOpacity={tones.top.opacity} />
          <stop offset="0.5" stopColor={tones.mid.color} stopOpacity={tones.mid.opacity} />
          <stop offset="1" stopColor={tones.edge.color} stopOpacity={tones.edge.opacity} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.84" cy="0.02" r="0.72">
          <stop
            offset="0"
            stopColor={wash.heroGlow.center.color}
            stopOpacity={wash.heroGlow.center.opacity}
          />
          <stop offset="1" stopColor={wash.heroGlow.edge.color} stopOpacity={wash.heroGlow.edge.opacity} />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-fade)`} />
      {hero ? <rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-glow)`} /> : null}
    </svg>
  );
}

function BackdropGlow({ id }: { id: string }) {
  return (
    <svg width="100%" height="100%" preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.46" r="0.62">
          <stop offset="0" stopColor={wash.glow.center.color} stopOpacity={wash.glow.center.opacity} />
          <stop offset="0.62" stopColor={wash.glow.mid.color} stopOpacity={wash.glow.mid.opacity} />
          <stop offset="1" stopColor={wash.glow.edge.color} stopOpacity={wash.glow.edge.opacity} />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-halo)`} />
    </svg>
  );
}
