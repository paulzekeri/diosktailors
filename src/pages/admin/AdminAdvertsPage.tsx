import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PromoSliderDialog } from '@/components/ui/PromoModal';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { repo } from '@/data';
import { adminKeys, systemKeys } from '@/data/queryKeys';
import type { PromoSlide } from '@/data/types';
import { colors, radius, spacing } from '@/theme';

const GRADIENT_PRESETS = [
  { label: 'Indigo Blue', value: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)' },
  { label: 'Emerald', value: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' },
  { label: 'Amber Gold', value: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)' },
  { label: 'Rose Plum', value: 'linear-gradient(135deg, #be185d 0%, #ec4899 100%)' },
  { label: 'Deep Terracotta', value: 'linear-gradient(135deg, #8B3A2B 0%, #C25E4C 100%)' },
] as const;

export function AdminAdvertsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState<PromoSlide | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const configQuery = useQuery({
    queryKey: adminKeys.config(),
    queryFn: () => repo.admin.getConfig(),
  });

  const promosQuery = useQuery({
    queryKey: adminKeys.promos(),
    queryFn: () => repo.admin.listPromos(),
  });

  const savePromoMutation = useMutation({
    mutationFn: (slide: PromoSlide) => repo.admin.savePromo(slide),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.promos() });
      void queryClient.invalidateQueries({ queryKey: systemKeys.promos() });
      toast.show({ message: 'Advert slide saved', tone: 'success' });
      setEditing(null);
    },
    onError: () => toast.show({ message: 'Could not save advert slide', tone: 'danger' }),
  });

  const deletePromoMutation = useMutation({
    mutationFn: (id: string) => repo.admin.deletePromo(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.promos() });
      void queryClient.invalidateQueries({ queryKey: systemKeys.promos() });
      toast.show({ message: 'Advert slide removed', tone: 'success' });
    },
    onError: () => toast.show({ message: 'Could not remove advert slide', tone: 'danger' }),
  });

  const saveConfigMutation = useMutation({
    mutationFn: (patch: { promoEnabled?: boolean; promoCampaignVersion?: string }) =>
      repo.admin.saveConfig(patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.config() });
      void queryClient.invalidateQueries({ queryKey: systemKeys.config() });
    },
  });

  const slides = promosQuery.data ?? [];
  const activeSlides = slides.filter((s) => s.active);
  const config = configQuery.data;

  function startNewSlide() {
    setEditing({
      id: `promo_${Date.now()}`,
      badge: 'NEW ANNOUNCEMENT',
      title: '',
      subtitle: '',
      emoji: '✨',
      gradient: GRADIENT_PRESETS[0].value,
      active: true,
      order: slides.length + 1,
    });
  }

  function pushCampaign() {
    const nextVersion = `v_${Date.now()}`;
    sessionStorage.removeItem('dioks.promo.sessionDismissed');
    saveConfigMutation.mutate(
      { promoEnabled: true, promoCampaignVersion: nextVersion },
      {
        onSuccess: () =>
          toast.show({
            message: 'Campaign pushed! Tailors will see this graphic slider on their next login.',
            tone: 'success',
          }),
      },
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Login Advert Slider</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Configure the OPay-style promotional graphic modal shown when tailors log in.
          </AppText>
        </div>
        <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
          <Button label="Preview Modal" variant="secondary" onPress={() => setPreviewOpen(true)} />
          <Button label="New Slide" onPress={startNewSlide} />
        </div>
      </div>

      {/* Campaign Toggle & Broadcast Controls */}
      {config ? (
        <Card tone="brand" style={{ gap: spacing.sm }} texture>
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <AppText variant="h3">
                Login Popup Status: {config.promoEnabled ? 'Active' : 'Paused'}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {activeSlides.length} active {activeSlides.length === 1 ? 'slide' : 'slides'} · Campaign ID {config.promoCampaignVersion}
              </AppText>
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
              <Button
                label={config.promoEnabled ? 'Pause Adverts' : 'Enable Adverts'}
                variant="secondary"
                onPress={() =>
                  saveConfigMutation.mutate(
                    { promoEnabled: !config.promoEnabled },
                    {
                      onSuccess: () =>
                        toast.show({
                          message: !config.promoEnabled ? 'Login adverts enabled' : 'Login adverts paused',
                          tone: 'success',
                        }),
                    },
                  )
                }
              />
              <Button
                label="Push New Campaign"
                onPress={pushCampaign}
                loading={saveConfigMutation.isPending}
              />
            </div>
          </div>
        </Card>
      ) : null}

      {/* Slides List */}
      {promosQuery.isLoading ? (
        <SkeletonList rows={3} />
      ) : slides.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: spacing.xl }}>
          <AppText variant="body" color={colors.inkMuted}>
            No advert slides yet. Tap New Slide to create your first graphic popup.
          </AppText>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
          {slides.map((slide) => (
            <Card key={slide.id} style={{ gap: spacing.sm, opacity: slide.active ? 1 : 0.65 }}>
              <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: radius.md,
                    background: slide.gradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 28,
                    flexShrink: 0,
                  }}
                >
                  {slide.emoji}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
                    <AppText variant="micro" color={colors.primary}>{slide.badge}</AppText>
                    <AppText variant="caption" color={colors.inkSubtle}>
                      · Order #{slide.order} · {slide.active ? 'Visible' : 'Hidden'}
                    </AppText>
                  </div>
                  <AppText variant="h3">{slide.title}</AppText>
                  <AppText variant="caption" color={colors.inkMuted}>{slide.subtitle}</AppText>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs }}>
                <Button
                  label={slide.active ? 'Hide' : 'Show'}
                  variant="ghost"
                  onPress={() => savePromoMutation.mutate({ ...slide, active: !slide.active })}
                />
                <Button label="Edit" variant="secondary" onPress={() => setEditing({ ...slide })} />
                <Button label="Delete" variant="ghost" onPress={() => deletePromoMutation.mutate(slide.id)} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Edit / Create Slide Modal */}
      {editing ? (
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
          onClick={() => setEditing(null)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 480 }}>
            <Card style={{ width: '100%', maxHeight: '90vh', overflowY: 'auto', gap: spacing.md }}>
              <AppText variant="h3">{editing.title ? 'Edit Advert Slide' : 'Create Advert Slide'}</AppText>

              {/* Live Graphic Preview Banner */}
              <div
                style={{
                  width: '100%',
                  height: 120,
                  borderRadius: radius.md,
                  background: editing.gradient,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: colors.white,
                  gap: 4,
                }}
              >
                <span style={{ fontSize: 36 }}>{editing.emoji}</span>
                <AppText variant="micro" weight="bold" color={colors.white}>
                  {editing.badge || 'BADGE'}
                </AppText>
              </div>

              <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
                <div style={{ width: 90 }}>
                  <TextField
                    label="Emoji / Icon"
                    value={editing.emoji}
                    onChangeText={(emoji) => setEditing({ ...editing, emoji })}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <TextField
                    label="Badge Label"
                    value={editing.badge}
                    onChangeText={(badge) => setEditing({ ...editing, badge: badge.toUpperCase() })}
                    placeholder="e.g. DOIK POINT REWARDS"
                  />
                </div>
              </div>

              <TextField
                label="Headline"
                value={editing.title}
                onChangeText={(title) => setEditing({ ...editing, title })}
                placeholder="e.g. Refer Tailors & Earn Free Renewals"
              />

              <TextField
                label="Message / Body"
                value={editing.subtitle}
                onChangeText={(subtitle) => setEditing({ ...editing, subtitle })}
                placeholder="Describe the promotion or announcement..."
                multiline
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                <AppText variant="label">Graphic Theme</AppText>
                <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {GRADIENT_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setEditing({ ...editing, gradient: preset.value })}
                      style={{
                        padding: '6px 12px',
                        borderRadius: radius.md,
                        background: preset.value,
                        color: colors.white,
                        border:
                          editing.gradient === preset.value
                            ? `3px solid ${colors.ink}`
                            : '2px solid transparent',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end', paddingTop: spacing.xs }}>
                <Button label="Cancel" variant="secondary" onPress={() => setEditing(null)} />
                <Button
                  label="Save Slide"
                  onPress={() => {
                    if (!editing.title.trim() || !editing.subtitle.trim()) {
                      toast.show({ message: 'Please enter a headline and message', tone: 'danger' });
                      return;
                    }
                    savePromoMutation.mutate(editing);
                  }}
                  loading={savePromoMutation.isPending}
                />
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      <PromoSliderDialog
        slides={activeSlides.length > 0 ? activeSlides : slides}
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
}
