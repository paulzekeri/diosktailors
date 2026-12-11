import { AppText } from './AppText';
import { alpha, radius, spacing, statusTheme, type ProjectStatus } from '@/theme';

/** Status is never colour-only: the label is always present (a11y rule §4.7). */
export function StatusPill({ status }: { status: ProjectStatus }) {
  const theme = statusTheme[status];
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignSelf: 'flex-start',
        borderRadius: radius.full,
        border: `1px solid ${alpha(theme.fg, 0.18)}`,
        backgroundColor: theme.bg,
        paddingLeft: spacing.sm + 2,
        paddingRight: spacing.sm + 2,
        paddingTop: spacing.xs,
        paddingBottom: spacing.xs,
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: spacing.md,
          right: spacing.md,
          height: 1,
          backgroundColor: 'var(--dioks-pill-sheen)',
          pointerEvents: 'none',
        }}
      />
      <AppText variant="micro" weight="semiBold" color={theme.fg}>
        {theme.label}
      </AppText>
    </span>
  );
}
