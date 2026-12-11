import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AppText } from './AppText';
import { Button } from './Button';
import { repo } from '@/data';
import { systemKeys } from '@/data/queryKeys';
import type { PromoSlide } from '@/data/types';
import { colors, radius, spacing } from '@/theme';
import { CloseIcon } from './icons';

const SESSION_DISMISS_KEY = 'dioks.promo.sessionDismissed';

export function PromoSliderDialog({
  slides,
  isOpen,
  onClose,
}: {
  slides: PromoSlide[];
  isOpen: boolean;
  onClose: () => void;
}) {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (isOpen) setCurrentSlide(0);
  }, [isOpen, slides.length]);

  if (!isOpen || slides.length === 0) return null;

  const safeIndex = Math.min(currentSlide, slides.length - 1);
  const slide = slides[safeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={slide.title}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.md,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          backgroundColor: colors.surface,
          borderRadius: radius.xl,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          aria-label="Close promotion"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: spacing.md,
            right: spacing.md,
            zIndex: 10,
            width: 36,
            height: 36,
            borderRadius: radius.full,
            backgroundColor: 'rgba(0, 0, 0, 0.25)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: colors.white,
          }}
        >
          <CloseIcon size={18} color={colors.white} />
        </button>

        {/* Graphic Header Slider */}
        <div
          style={{
            width: '100%',
            height: 205,
            background: slide.gradient,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.lg,
            color: colors.white,
            textAlign: 'center',
            position: 'relative',
            transition: 'background 0.35s ease',
          }}
        >
          <div
            style={{
              fontSize: 56,
              marginBottom: spacing.xs,
              filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.15))',
            }}
          >
            {slide.emoji}
          </div>
          {slide.badge ? (
            <div
              style={{
                padding: '4px 12px',
                borderRadius: radius.full,
                backgroundColor: 'rgba(255, 255, 255, 0.22)',
                backdropFilter: 'blur(4px)',
                marginBottom: spacing.xs,
              }}
            >
              <AppText variant="micro" weight="bold" color={colors.white}>
                {slide.badge}
              </AppText>
            </div>
          ) : null}
        </div>

        {/* Content Body */}
        <div
          style={{
            padding: spacing.lg,
            display: 'flex',
            flexDirection: 'column',
            gap: spacing.md,
            textAlign: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="h2">{slide.title}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {slide.subtitle}
            </AppText>
          </div>

          {/* Pagination Dots */}
          {slides.length > 1 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: spacing.xs,
                paddingTop: spacing.xs,
              }}
            >
              {slides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Go to slide ${index + 1}`}
                  onClick={() => setCurrentSlide(index)}
                  style={{
                    width: safeIndex === index ? 24 : 8,
                    height: 8,
                    borderRadius: radius.full,
                    backgroundColor: safeIndex === index ? colors.primary : colors.border,
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.25s ease',
                  }}
                />
              ))}
            </div>
          ) : null}

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, paddingTop: spacing.xs }}>
            {safeIndex < slides.length - 1 ? (
              <Button label="Next" onPress={() => setCurrentSlide((c) => c + 1)} />
            ) : (
              <Button label="Got it, Let's Sew!" onPress={onClose} />
            )}
            {safeIndex > 0 ? (
              <button
                type="button"
                onClick={() => setCurrentSlide((c) => c - 1)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: spacing.xs,
                }}
              >
                <AppText variant="label" color={colors.inkMuted}>
                  ← Previous slide
                </AppText>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PromoModal() {
  const [isOpen, setIsOpen] = useState(false);

  const configQuery = useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });

  const promosQuery = useQuery({
    queryKey: systemKeys.promos(),
    queryFn: () => repo.system.listPromos(),
  });

  const config = configQuery.data;
  const slides = promosQuery.data ?? [];

  useEffect(() => {
    if (!config || !config.promoEnabled || slides.length === 0) return;
    const dismissedVersion = sessionStorage.getItem(SESSION_DISMISS_KEY);
    if (dismissedVersion !== config.promoCampaignVersion) {
      const timer = setTimeout(() => setIsOpen(true), 450);
      return () => clearTimeout(timer);
    }
  }, [config, slides.length]);

  function handleClose() {
    setIsOpen(false);
    if (config) {
      sessionStorage.setItem(SESSION_DISMISS_KEY, config.promoCampaignVersion);
    }
  }

  return <PromoSliderDialog slides={slides} isOpen={isOpen} onClose={handleClose} />;
}
