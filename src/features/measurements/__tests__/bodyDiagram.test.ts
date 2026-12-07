import { describe, expect, it } from 'vitest';

import { STANDARD_CATEGORIES } from '@/data';

import { FEMALE_GUIDES, MALE_GUIDES } from '../BodyDiagram';

describe('BodyDiagram anchor coverage', () => {
  const allAnchors = new Set(
    STANDARD_CATEGORIES.flatMap((category) =>
      category.fields.map((field) => field.bodyAnchor ?? field.id),
    ),
  );

  it('maps every standard category measurement anchor on both Female and Male schematics', () => {
    for (const anchor of allAnchors) {
      expect(FEMALE_GUIDES[anchor], `Missing female anchor "${anchor}"`).toBeDefined();
      expect(MALE_GUIDES[anchor], `Missing male anchor "${anchor}"`).toBeDefined();
    }
  });
});
