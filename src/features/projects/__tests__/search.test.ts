import { describe, expect, it } from 'vitest';

import type { Project } from '@/data';

import { filterProjectsByTerm } from '../search';

function makeProject(overrides: Partial<Project>): Project {
  return {
    id: 'p1',
    businessId: 'b1',
    customerId: 'c1',
    name: 'Bridal Reception Gown',
    status: 'in_progress',
    orderReceivedAt: '2026-12-01',
    expectedDeliveryAt: '2026-12-20',
    attachments: [],
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

describe('filterProjectsByTerm', () => {
  const projects: Project[] = [
    makeProject({ id: 'p1', customerId: 'c1', name: 'Bridal Reception Gown', description: 'Ivory satin corset' }),
    makeProject({ id: 'p2', customerId: 'c2', name: 'Senator Kaftan', notes: 'Gold embroidery on placket' }),
    makeProject({ id: 'p3', customerId: 'c3', name: 'Aso-Ebi Two-Piece' }),
  ];

  const names: Record<string, string> = {
    c1: 'Adaeze Nwosu',
    c2: 'Tunde Balogun',
    c3: 'Bisi Okafor',
  };

  it('returns all projects when search term is empty or whitespace', () => {
    expect(filterProjectsByTerm(projects, names, '')).toHaveLength(3);
    expect(filterProjectsByTerm(projects, names, '   ')).toHaveLength(3);
  });

  it('matches job name, customer name, description, and notes case-insensitively', () => {
    expect(filterProjectsByTerm(projects, names, 'kaftan').map((p) => p.id)).toEqual(['p2']);
    expect(filterProjectsByTerm(projects, names, 'adaeze').map((p) => p.id)).toEqual(['p1']);
    expect(filterProjectsByTerm(projects, names, 'ivory satin').map((p) => p.id)).toEqual(['p1']);
    expect(filterProjectsByTerm(projects, names, 'placket').map((p) => p.id)).toEqual(['p2']);
    expect(filterProjectsByTerm(projects, names, 'bisi').map((p) => p.id)).toEqual(['p3']);
  });
});
