import type { CSSProperties } from 'react';

import { colors, radius, spacing } from '@/theme';

type Props = {
  width?: number | string;
  height?: number;
  /** Corner radius. Defaults to half the height, so lines read as pills. */
  round?: number;
  style?: CSSProperties;
};

export function Skeleton({ width = '100%', height = 14, round, style }: Props) {
  return (
    <div
      aria-hidden="true"
      className="dioks-skeleton"
      style={{
        backgroundColor: colors.skeleton,
        width,
        height,
        borderRadius: round ?? height / 2,
        flexShrink: 0,
        ...style,
      }}
    />
  );
}

/** Paragraph placeholder; the last line is short so it reads as text. */
export function SkeletonText({ lines = 2 }: { lines?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          height={12}
          width={index === lines - 1 ? '60%' : '100%'}
          round={radius.xs / 2}
        />
      ))}
    </div>
  );
}

/** A list row: avatar disc plus two lines — customers, projects, reminders. */
export function SkeletonRow() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 56,
        paddingTop: spacing.sm,
        paddingBottom: spacing.sm,
      }}
    >
      <Skeleton width={44} height={44} round={radius.full} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <Skeleton width="55%" height={12} />
        <Skeleton width="35%" height={10} />
      </div>
    </div>
  );
}

/** Repeated rows for a list screen's loading state. */
export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonRow key={index} />
      ))}
    </div>
  );
}
