import { describe, expect, it } from 'vitest';

import { colors, texture, wash } from '@/theme';

/**
 * Native SVG ignores alpha inside a colour string (`rgba(...)`), so a gradient
 * stop written that way paints at full strength — that is what turned every
 * phone screen solid forest green while the web looked correct. These tests keep
 * the contract: colour and opacity travel separately.
 */
describe('SVG ambience tokens', () => {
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

  it('exposes every wash stop as a hex colour plus a numeric opacity', () => {
    for (const stop of stops) {
      expect(stop.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(stop.opacity).toBeGreaterThanOrEqual(0);
      expect(stop.opacity).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the canvas stop fully transparent', () => {
    expect(wash.screen.edge).toEqual({ color: colors.canvas, opacity: 0 });
  });

  it('keeps the weave alpha separate for the same reason', () => {
    expect(texture.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(texture.opacity).toBeGreaterThan(0);
    expect(texture.opacity).toBeLessThan(1);
  });
});
