import type { Project } from '@/data';

/**
 * Case-insensitive search across project name, customer name, description, and notes.
 */
export function filterProjectsByTerm(
  projects: ReadonlyArray<Project>,
  customerNames: Record<string, string>,
  term: string,
): Project[] {
  const q = term.trim().toLowerCase();
  if (!q) return [...projects];

  return projects.filter((project) => {
    const customerName = customerNames[project.customerId] ?? '';
    return (
      project.name.toLowerCase().includes(q) ||
      customerName.toLowerCase().includes(q) ||
      (project.description ?? '').toLowerCase().includes(q) ||
      (project.notes ?? '').toLowerCase().includes(q)
    );
  });
}
