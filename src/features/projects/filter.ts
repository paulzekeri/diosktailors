import type { ProjectFilter } from '@/data';
import type { Project } from '@/data/types';
import { isOverdue } from '@/lib/projectStatus';

export function matchesProjectFilter(
  project: Project,
  filter: ProjectFilter,
  overdue: boolean,
): boolean {
  switch (filter) {
    case 'active':
      return !['delivered', 'archived'].includes(project.status);
    case 'scheduled':
      return project.status === 'pending' && Boolean(project.proposedStartAt);
    case 'pending':
      return project.status === 'pending';
    case 'in_progress':
      return project.status === 'in_progress';
    case 'overdue':
      return overdue;
    case 'completed':
      return project.status === 'completed';
    case 'delivered':
      return project.status === 'delivered';
    case 'archived':
      return project.status === 'archived';
    case 'all':
      return true;
    default:
      return true;
  }
}
