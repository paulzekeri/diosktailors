import { useNavigate } from 'react-router-dom';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { Wash } from './Wash';
import { READ_ONLY_COPY } from '@/features/subscription/copy';
import { goBack } from '@/lib/navigation';
import { colors, layout, spacing } from '@/theme';

/**
 * Rendered **instead of** a create/edit screen when the subscription has lapsed.
 */
export function PaywallNotice({ backTo = '/home' }: { backTo?: string }) {
  const navigate = useNavigate();

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: colors.canvas,
      }}
    >
      <Wash variant="screen" />
      <div
        style={{
          position: 'relative',
          flex: 1,
          paddingTop: spacing.xxl,
          paddingLeft: layout.gutter,
          paddingRight: layout.gutter,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <Card tone="brand" style={{ gap: spacing.md }}>
          <AppText variant="h2">{READ_ONLY_COPY.title}</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            {READ_ONLY_COPY.banner}
          </AppText>
          <AppText variant="caption" color={colors.inkSubtle}>
            Nothing has been deleted and nothing is lost — every customer, measurement and job is still on file.
          </AppText>

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md, paddingTop: spacing.sm }}>
            <Button
              label={READ_ONLY_COPY.action}
              onPress={() => navigate('/settings/subscription')}
            />
            <button
              type="button"
              aria-label={READ_ONLY_COPY.back}
              onClick={() => goBack(navigate, backTo)}
              style={{
                minHeight: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" color={colors.inkMuted} center>
                {READ_ONLY_COPY.back}
              </AppText>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
