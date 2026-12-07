import type { ReactNode } from 'react';

import { AppText } from './AppText';
import { Button } from './Button';
import { colors, radius, spacing } from '@/theme';

type Props = {
  title: string;
  description?: string;
  /** Usually an icon; a soft disc keeps the copy centred. */
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  /** `error` tints the disc for failed loads; default is the quiet empty state. */
  tone?: 'default' | 'error';
};

/** Empty, no-results and error states share this shape (design contract §4.6). */
export function EmptyState({ title, description, icon, actionLabel, onAction, tone = 'default' }: Props) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: spacing.md,
        paddingTop: spacing.xxxl,
        paddingBottom: spacing.xxxl,
        paddingLeft: spacing.lg,
        paddingRight: spacing.lg,
      }}
    >
      {icon ? (
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: radius.full,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tone === 'error' ? colors.dangerSoft : colors.primaryTint,
            border: `1px solid ${tone === 'error' ? colors.dangerSoft : colors.primarySoft}`,
          }}
        >
          {icon}
        </div>
      ) : null}
      <AppText variant="h3" center>
        {title}
      </AppText>
      {description ? (
        <AppText variant="body" color={colors.inkMuted} center>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" fullWidth={false} />
      ) : null}
    </div>
  );
}
