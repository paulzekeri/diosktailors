import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PLAN_NAMES, planPriceNgn, type PlanKey } from '@/features/plans/entitlements';
import { useSystemConfig } from '@/features/system/queries';
import { formatNaira } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { colors, layout, spacing } from '@/theme';

type Props = {
  title: string;
  description: string;
  requiredPlan?: PlanKey;
  roleRestricted?: boolean;
  backTo?: string;
  backLabel?: string;
  extraNote?: string;
};

export function UpgradePromptCard({
  title,
  description,
  requiredPlan = 'standard',
  roleRestricted = false,
  backTo = '/home',
  backLabel = '← Back',
  extraNote,
}: Props) {
  const navigate = useNavigate();
  const sysConfig = useSystemConfig();
  const price = planPriceNgn(requiredPlan, sysConfig.data);

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
      <button
        type="button"
        onClick={() => goBack(navigate, backTo)}
        style={{
          minHeight: layout.touchTarget,
          display: 'inline-flex',
          alignItems: 'center',
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <AppText variant="label" weight="semiBold" color={colors.primary}>
          {backLabel}
        </AppText>
      </button>

      <Card tone={roleRestricted ? 'muted' : 'brand'} style={{ gap: spacing.md }}>
        <AppText variant="micro" color={roleRestricted ? colors.inkMuted : colors.primary}>
          {roleRestricted
            ? 'ROLE ACCESS'
            : `${PLAN_NAMES[requiredPlan].toUpperCase()} PLAN · ${formatNaira(price)}/YR`}
        </AppText>
        <AppText variant="h2">{title}</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          {description}
        </AppText>
        {extraNote ? (
          <AppText variant="caption" color={colors.inkMuted}>
            {extraNote}
          </AppText>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, paddingTop: spacing.xs }}>
          {!roleRestricted ? (
            <Button
              label={`Upgrade to ${PLAN_NAMES[requiredPlan]} (${formatNaira(price)}/year)`}
              onPress={() => navigate('/settings/subscription')}
            />
          ) : null}
          <Button
            label="Return to studio"
            variant={roleRestricted ? 'primary' : 'secondary'}
            onPress={() => goBack(navigate, backTo)}
          />
        </div>
      </Card>
    </Screen>
  );
}
