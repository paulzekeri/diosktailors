import { describe, expect, it } from 'vitest';

import { STANDARD_CATEGORIES } from '@/data';

import {
  CATEGORY_TO_DIAGRAM,
  DIAGRAM_CATALOG,
  DIAGRAM_GUIDES,
} from '../diagrams/categoryDiagrams';

describe('BodyDiagram category alignment & anchor coverage', () => {
  it('ships 3 diagrams for Men and 6 diagrams for Women (9 total)', () => {
    const male = DIAGRAM_CATALOG.filter((entry) => entry.gender === 'male');
    const female = DIAGRAM_CATALOG.filter((entry) => entry.gender === 'female');
    expect(male).toHaveLength(3);
    expect(female).toHaveLength(6);
    expect(DIAGRAM_CATALOG).toHaveLength(9);
  });

  it('maps every field of all 3 Male and 6 Female categories to a guide on its aligned diagram', () => {
    const genderedCategories = STANDARD_CATEGORIES.filter((cat) => cat.gender !== 'unisex');
    expect(genderedCategories).toHaveLength(9);

    for (const category of genderedCategories) {
      const diagramId = CATEGORY_TO_DIAGRAM[category.id];
      expect(diagramId, `Missing diagram mapping for ${category.id}`).toBeDefined();

      const guides = DIAGRAM_GUIDES[diagramId!];
      expect(guides, `Missing guide map for ${diagramId}`).toBeDefined();

      for (const field of category.fields) {
        const anchor = field.bodyAnchor ?? field.id;
        expect(
          guides[anchor],
          `Missing anchor "${anchor}" for field "${field.label}" on diagram "${diagramId}"`,
        ).toBeDefined();
      }
    }
  });
});
