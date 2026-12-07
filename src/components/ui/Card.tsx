import { useId, useState, type CSSProperties, type ReactNode } from 'react';

import { colors, radius, shadows, spacing, texture } from '@/theme';

type Tone = 'default' | 'muted' | 'brand';

type Props = {
  children: ReactNode;
  onPress?: () => void;
  style?: CSSProperties;
  /** Deeper lift for hero cards. */
  elevated?: boolean;
  padded?: boolean;
  /** Drop the resting shadow for dense or nested surfaces. */
  flat?: boolean;
  /** Tinted fill: quiet section (`muted`) or wine-washed highlight (`brand`). */
  tone?: Tone;
  /** 3px rule on the leading edge — marks the row that needs attention. */
  accent?: 'primary' | 'gold' | 'danger';
  /** Fine diagonal weave — the paper feel on stat tiles and quiet cards. */
  texture?: boolean;
  accessibilityLabel?: string;
};

const TONES: Record<Tone, CSSProperties> = {
  default: { backgroundColor: colors.surface, borderColor: colors.border },
  muted: { backgroundColor: colors.surfaceMuted, borderColor: colors.hairline },
  brand: { backgroundColor: colors.primaryTint, borderColor: colors.primarySoft },
};

const ACCENTS = { primary: colors.primary, gold: colors.gold, danger: colors.danger } as const;

export function Card({
  children,
  onPress,
  style,
  elevated,
  padded = true,
  flat,
  tone = 'default',
  accent,
  texture: woven,
  accessibilityLabel,
}: Props) {
  const [pressed, setPressed] = useState(false);

  const baseStyle: CSSProperties = {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    borderRadius: radius.lg,
    border: '1px solid',
    textAlign: 'left',
    width: '100%',
    ...TONES[tone],
    ...(!flat ? (elevated ? shadows.e2 : shadows.ambient) : undefined),
    ...(padded ? { padding: spacing.lg } : undefined),
    ...(accent ? { borderLeftWidth: 3, borderLeftColor: ACCENTS[accent] } : undefined),
    ...(pressed
      ? {
          backgroundColor: tone === 'brand' ? colors.primarySoft : colors.surfaceMuted,
          transform: 'scale(0.995)',
        }
      : undefined),
    transition: 'transform 120ms ease, background-color 120ms ease',
    ...style,
  };

  const content = (
    <>
      {woven ? <LinenWeave /> : null}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 1,
          left: spacing.lg,
          right: spacing.lg,
          height: 1,
          backgroundColor: colors.highlight,
          opacity: 0.9,
          pointerEvents: 'none',
        }}
      />
      {children}
    </>
  );

  if (!onPress) {
    return <div style={baseStyle}>{content}</div>;
  }

  return (
    <button
      type="button"
      className="dioks-pressable-card"
      aria-label={accessibilityLabel}
      onClick={onPress}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      style={{
        ...baseStyle,
        cursor: 'pointer',
        appearance: 'none',
        font: 'inherit',
        color: 'inherit',
      }}
    >
      {content}
    </button>
  );
}

/** Decorative diagonal weave clipped to the card's radius. */
function LinenWeave() {
  const uid = `weave-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: radius.lg,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <svg width="100%" height="100%" style={{ display: 'block' }}>
        <defs>
          <pattern
            id={uid}
            width={texture.spacing}
            height={texture.spacing}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={texture.spacing}
              stroke={texture.color}
              strokeOpacity={texture.opacity}
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill={`url(#${uid})`} />
      </svg>
    </div>
  );
}
