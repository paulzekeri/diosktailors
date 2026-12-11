import { describe, expect, it } from 'vitest';

import { alpha, colors, DARK_COLORS, LIGHT_COLORS, texture, wash } from '@/theme';

describe('SVG ambience and dual-theme tokens', () => {
  const stops = [
    wash.screen.top,
    wash.screen.mid,
    wash.screen.edge,
    wash.hero.top,
    wash.hero.mid,
    wash.hero.edge,
    wash.glow.center,
    wash.glow.mid,
    wash.glow.edge,
    wash.heroGlow.center,
    wash.heroGlow.edge,
  ];

  it('keeps every wash stop free of inline rgba() with numeric opacity separate', () => {
    for (const stop of stops) {
      expect(stop.color).not.toMatch(/^rgba?\(/i);
      expect(stop.color).toMatch(/^(#[0-9A-Fa-f]{6}|var\(--dioks-[a-z0-9-]+\))$/);
      expect(stop.opacity).toBeGreaterThanOrEqual(0);
      expect(stop.opacity).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the canvas stop fully transparent', () => {
    expect(wash.screen.edge).toEqual({ color: colors.canvas, opacity: 0 });
  });

  it('keeps the weave alpha separate for the same reason', () => {
    expect(texture.color).not.toMatch(/^rgba?\(/i);
    expect(texture.opacity).toBeGreaterThan(0);
    expect(texture.opacity).toBeLessThan(1);
  });

  it('defines matching valid 6-digit hex palettes for both light and dark modes', () => {
    const lightKeys = Object.keys(LIGHT_COLORS).sort();
    const darkKeys = Object.keys(DARK_COLORS).sort();
    expect(darkKeys).toEqual(lightKeys);

    for (const key of lightKeys) {
      const k = key as keyof typeof LIGHT_COLORS;
      expect(LIGHT_COLORS[k]).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(DARK_COLORS[k]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }

    // Dark canvas matches midnight slate-teal (#0E212B), never pure black (#000000)
    expect(DARK_COLORS.canvas).toBe('#0E212B');
    expect(DARK_COLORS.canvas).not.toBe('#000000');
  });

  it('exposes every color key as a --dioks-* CSS custom property', () => {
    for (const key of Object.keys(LIGHT_COLORS)) {
      const tokenValue = colors[key as keyof typeof colors];
      expect(tokenValue).toMatch(/^var\(--dioks-[a-z0-9-]+\)$/);
    }
  });

  it('converts both hex strings and CSS variables via alpha()', () => {
    expect(alpha('#0C7A1B', 0.25)).toBe('rgba(12, 122, 27, 0.25)');
    expect(alpha(colors.ink, 0.35)).toBe('rgba(var(--dioks-ink-rgb), 0.35)');
  });
});
