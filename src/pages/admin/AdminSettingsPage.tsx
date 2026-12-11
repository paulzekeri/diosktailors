import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { repo } from '@/data';
import { adminKeys, systemKeys } from '@/data/queryKeys';
import type { WhatsAppTemplateKey } from '@/data/types';
import { colors, radius, spacing } from '@/theme';

export function AdminSettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const configQuery = useQuery({
    queryKey: adminKeys.config(),
    queryFn: () => repo.admin.getConfig(),
  });

  const templatesQuery = useQuery({
    queryKey: adminKeys.whatsappTemplates(),
    queryFn: () => repo.admin.listDefaultWhatsAppTemplates(),
  });

  const [basicPriceNgn, setBasicPriceNgn] = useState('3000');
  const [standardPriceNgn, setStandardPriceNgn] = useState('5000');
  const [premiumPriceNgn, setPremiumPriceNgn] = useState('10000');
  const [subDays, setSubDays] = useState('365');
  const [trialDays, setTrialDays] = useState('14');
  const [bonusCoins, setBonusCoins] = useState('500');
  const [thresholdCoins, setThresholdCoins] = useState('3000');
  const [minPayoutPoints, setMinPayoutPoints] = useState('2000');
  const [maxStaffSeats, setMaxStaffSeats] = useState('5');
  const [defaultRefCode, setDefaultRefCode] = useState('DIOKS-ADMIN');
  const [supportWhatsApp, setSupportWhatsApp] = useState('+2348031234567');

  const [editingTemplate, setEditingTemplate] = useState<{
    key: WhatsAppTemplateKey;
    label: string;
    body: string;
  } | null>(null);

  useEffect(() => {
    const cfg = configQuery.data;
    if (!cfg) return;
    setBasicPriceNgn(String(cfg.basicPriceNgn ?? cfg.subscriptionPriceNgn));
    setStandardPriceNgn(String(cfg.standardPriceNgn ?? 5000));
    setPremiumPriceNgn(String(cfg.premiumPriceNgn ?? 10000));
    setSubDays(String(cfg.subscriptionDays));
    setTrialDays(String(cfg.trialDays));
    setBonusCoins(String(cfg.referralBonusCoins));
    setThresholdCoins(String(cfg.coinRedemptionThreshold));
    setMinPayoutPoints(String(cfg.minPayoutPoints ?? 2000));
    setMaxStaffSeats(String(cfg.maxStaffSeats ?? 5));
    setDefaultRefCode(cfg.defaultAdminReferralCode);
    setSupportWhatsApp(cfg.supportWhatsAppNumber ?? '+2348031234567');
  }, [configQuery.data]);

  const saveConfigMutation = useMutation({
    mutationFn: () => {
      const parsedBasic = Math.max(100, Number(basicPriceNgn) || 3000);
      const parsedStandard = Math.max(100, Number(standardPriceNgn) || 5000);
      const parsedPremium = Math.max(100, Number(premiumPriceNgn) || 10000);
      const parsedSubDays = Math.max(1, Number(subDays) || 365);
      const parsedTrialDays = Math.max(1, Number(trialDays) || 14);
      const parsedBonus = Math.max(0, Number(bonusCoins) || 500);
      const parsedThreshold = Math.max(100, Number(thresholdCoins) || 3000);
      const parsedMinPayout = Math.max(100, Number(minPayoutPoints) || 2000);
      const parsedMaxStaff = Math.max(1, Number(maxStaffSeats) || 5);
      const cleanedCode = defaultRefCode.trim().toUpperCase() || 'DIOKS-ADMIN';
      const cleanedSupportWhatsapp = supportWhatsApp.trim() || '+2348031234567';

      return repo.admin.saveConfig({
        subscriptionPriceNgn: parsedBasic,
        basicPriceNgn: parsedBasic,
        standardPriceNgn: parsedStandard,
        premiumPriceNgn: parsedPremium,
        subscriptionDays: parsedSubDays,
        trialDays: parsedTrialDays,
        referralBonusCoins: parsedBonus,
        coinRedemptionThreshold: parsedThreshold,
        minPayoutPoints: parsedMinPayout,
        maxStaffSeats: parsedMaxStaff,
        defaultAdminReferralCode: cleanedCode,
        supportWhatsAppNumber: cleanedSupportWhatsapp,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.config() });
      void queryClient.invalidateQueries({ queryKey: systemKeys.config() });
      toast.show({ message: 'Platform configuration saved', tone: 'success' });
    },
    onError: () => toast.show({ message: 'Could not save configuration', tone: 'danger' }),
  });

  const toggleCatalogMutation = useMutation({
    mutationFn: (enabled: boolean) =>
      repo.admin.saveConfig({ styleCatalogEnabled: enabled }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.config() });
      void queryClient.invalidateQueries({ queryKey: systemKeys.config() });
      toast.show({
        message: updated.styleCatalogEnabled
          ? 'Style Catalog enabled for tailors'
          : 'Style Catalog hidden for V1 launch',
        tone: 'success',
      });
    },
    onError: () => toast.show({ message: 'Could not update module toggle', tone: 'danger' }),
  });

  const saveTemplateMutation = useMutation({
    mutationFn: ({ key, body }: { key: WhatsAppTemplateKey; body: string }) =>
      repo.admin.saveDefaultWhatsAppTemplate(key, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.whatsappTemplates() });
      toast.show({ message: 'Default WhatsApp template updated', tone: 'success' });
      setEditingTemplate(null);
    },
    onError: () => toast.show({ message: 'Could not update template', tone: 'danger' }),
  });

  const templates = templatesQuery.data ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">System Configuration</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Adjust annual tier pricing, DOIK POINT rules, staff limits, default referral code, global support WhatsApp, and WhatsApp templates.
        </AppText>
      </div>

      {configQuery.isLoading ? (
        <SkeletonList rows={3} />
      ) : (
        <Card style={{ gap: spacing.md }}>
          <AppText variant="h3">Annual Tiers &amp; DOIK POINT Parameters</AppText>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: spacing.md,
            }}
          >
            <TextField
              label="Basic Annual Price (₦)"
              value={basicPriceNgn}
              onChangeText={setBasicPriceNgn}
              keyboardType="numeric"
            />
            <TextField
              label="Standard Annual Price (₦)"
              value={standardPriceNgn}
              onChangeText={setStandardPriceNgn}
              keyboardType="numeric"
            />
            <TextField
              label="Premium Annual Price (₦)"
              value={premiumPriceNgn}
              onChangeText={setPremiumPriceNgn}
              keyboardType="numeric"
            />
            <TextField
              label="Plan Duration (Days)"
              value={subDays}
              onChangeText={setSubDays}
              keyboardType="numeric"
            />
            <TextField
              label="Free Trial (Days)"
              value={trialDays}
              onChangeText={setTrialDays}
              keyboardType="numeric"
            />
            <TextField
              label="DOIK POINT per Referral"
              value={bonusCoins}
              onChangeText={setBonusCoins}
              keyboardType="numeric"
            />
            <TextField
              label="Studio Redemption Threshold (Points)"
              value={thresholdCoins}
              onChangeText={setThresholdCoins}
              keyboardType="numeric"
            />
            <TextField
              label="Min Marketer Payout (Points)"
              value={minPayoutPoints}
              onChangeText={setMinPayoutPoints}
              keyboardType="numeric"
            />
            <TextField
              label="Premium Max Staff Seats"
              value={maxStaffSeats}
              onChangeText={setMaxStaffSeats}
              keyboardType="numeric"
            />
            <TextField
              label="Default Admin Referral Code"
              value={defaultRefCode}
              onChangeText={(v) => setDefaultRefCode(v.toUpperCase())}
              autoCapitalize="characters"
            />
            <TextField
              label="Global Support WhatsApp Number"
              value={supportWhatsApp}
              onChangeText={setSupportWhatsApp}
              placeholder="+2348031234567"
              keyboardType="phone-pad"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: spacing.xs }}>
            <Button
              label="Save Configuration"
              fullWidth={false}
              onPress={() => saveConfigMutation.mutate()}
              loading={saveConfigMutation.isPending}
            />
          </div>
        </Card>
      )}

      {/* Optional / Future Pro Modules */}
      {configQuery.data ? (
        <Card style={{ gap: spacing.md }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <AppText variant="h3">Optional Modules &amp; V1 Rollout</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              Keep heavy media features deferred in the background during V1 launch while preserving database readiness for future Pro plans.
            </AppText>
          </div>

          <div
            style={{
              padding: spacing.md,
              borderRadius: radius.md,
              backgroundColor: colors.surfaceMuted,
              border: `1px solid ${colors.border}`,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <AppText variant="label" weight="bold">
                Style Catalog (Lookbook Photos)
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Status:{' '}
                <span style={{ fontWeight: 700, color: configQuery.data.styleCatalogEnabled ? colors.success : colors.inkMuted }}>
                  {configQuery.data.styleCatalogEnabled ? 'Enabled (Visible to tailors)' : 'Disabled / Hidden for V1'}
                </span>
              </AppText>
              <AppText variant="caption" color={colors.inkSubtle}>
                Schema and repository remain ready in the background so you can turn this on later for paid/Pro studios without DB migrations.
              </AppText>
            </div>
            <Button
              label={configQuery.data.styleCatalogEnabled ? 'Disable for V1' : 'Enable Style Catalog'}
              variant={configQuery.data.styleCatalogEnabled ? 'secondary' : 'primary'}
              fullWidth={false}
              loading={toggleCatalogMutation.isPending}
              onPress={() => toggleCatalogMutation.mutate(!configQuery.data!.styleCatalogEnabled)}
            />
          </div>
        </Card>
      ) : null}

      {/* Global Default WhatsApp Templates */}
      <Card style={{ gap: spacing.md }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <AppText variant="h3">Global Default WhatsApp Templates</AppText>
          <AppText variant="caption" color={colors.inkMuted}>
            New tailor studios inherit these message templates upon registration. Tokens:{' '}
            {'{{customer}}'}, {'{{project}}'}, {'{{date}}'}, {'{{business}}'}.
          </AppText>
        </div>

        {templatesQuery.isLoading ? (
          <SkeletonList rows={3} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {templates.map((tpl) => (
              <div
                key={tpl.key}
                style={{
                  padding: spacing.sm,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  border: `1px solid ${colors.border}`,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}
              >
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="label" weight="bold">
                    {tpl.label}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {tpl.body}
                  </AppText>
                </div>
                <Button
                  label="Edit"
                  variant="secondary"
                  fullWidth={false}
                  onPress={() => setEditingTemplate({ ...tpl })}
                />
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card tone="brand" style={{ gap: spacing.sm }} texture>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: spacing.md,
          }}
        >
          <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <AppText variant="micro" color={colors.primary}>
              TEAM &amp; DEVELOPER ACCESS
            </AppText>
            <AppText variant="h3">Admin &amp; Support Accounts</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              Primary owner: <span style={{ fontWeight: 700 }}>admin@dioks.app</span> (password{' '}
              <span style={{ fontWeight: 700 }}>admin123</span>). Create additional Admin or Support users in Team settings.
            </AppText>
          </div>
          <Button
            label="Manage Team"
            variant="secondary"
            fullWidth={false}
            onPress={() => navigate('/admin/team')}
          />
        </div>
      </Card>

      {/* Template Editor Modal */}
      {editingTemplate ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.md,
            zIndex: 1000,
          }}
          onClick={() => setEditingTemplate(null)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 460 }}>
            <Card style={{ width: '100%', gap: spacing.md }}>
              <AppText variant="h3">Edit Default: {editingTemplate.label}</AppText>
              <TextField
                label="Message Body"
                value={editingTemplate.body}
                onChangeText={(body) => setEditingTemplate({ ...editingTemplate, body })}
                multiline
                numberOfLines={4}
                helper="Supports {{customer}}, {{project}}, {{date}}, {{business}}."
              />
              <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' }}>
                <Button
                  label="Cancel"
                  variant="secondary"
                  fullWidth={false}
                  onPress={() => setEditingTemplate(null)}
                />
                <Button
                  label="Save Template"
                  fullWidth={false}
                  onPress={() => {
                    if (!editingTemplate.body.trim()) {
                      toast.show({ message: 'Template message cannot be empty', tone: 'danger' });
                      return;
                    }
                    saveTemplateMutation.mutate({
                      key: editingTemplate.key,
                      body: editingTemplate.body.trim(),
                    });
                  }}
                  loading={saveTemplateMutation.isPending}
                />
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
