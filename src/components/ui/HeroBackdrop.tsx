import { useId } from 'react';

import heroPhoto from '@/assets/images/hero-tailoring.jpg';
import { colors } from '@/theme';

type Props = {
  /** Photo band height below the safe area (reference: 355px). */
  height?: number;
};

/**
 * The landing hero photo, blended into the ivory canvas: a left-to-right ivory
 * wash so the headline sits on clean paper, and a bottom fade so the photo
 * dissolves into the page.
 * Decorative only — hidden from screen readers, never pressable.
 */
export function HeroBackdrop({ height = 355 }: Props) {
  const raw = useId();
  const id = `hero-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: `calc(${height}px + env(safe-area-inset-top, 0px))`,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <img
        src={heroPhoto}
        alt=""
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'right center',
        }}
      />

      <svg
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, display: 'block' }}
      >
        <defs>
          <Linear id={`${id}-h`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={colors.canvas} stopOpacity={1} />
            <stop offset="0.42" stopColor={colors.canvas} stopOpacity={0.96} />
            <stop offset="0.72" stopColor={colors.canvas} stopOpacity={0.35} />
            <stop offset="1" stopColor={colors.canvas} stopOpacity={0} />
          </Linear>
          <Linear id={`${id}-v`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={colors.canvas} stopOpacity={0.12} />
            <stop offset="0.42" stopColor={colors.canvas} stopOpacity={0.2} />
            <stop offset="0.7" stopColor={colors.canvas} stopOpacity={0.85} />
            <stop offset="1" stopColor={colors.canvas} stopOpacity={1} />
          </Linear>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id}-h)`} />
        <rect width="100%" height="100%" fill={`url(#${id}-v)`} />
      </svg>
    </div>
  );
}

const Linear = 'linearGradient';
