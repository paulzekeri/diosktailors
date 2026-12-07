import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { ChevronRightIcon, ProjectsIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError, type Project } from '@/data';
import { useCustomers } from '@/features/customers/queries';
import { useProjects, useSetProjectStatus } from '@/features/projects/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { actionsFor } from '@/lib/projectStatus';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { colors, layout, spacing } from '@/theme';

/**
 * Archived jobs grouped by year, searchable, with reopen.
 */
export function ArchivedPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const archived = useProjects('archived');
  const customers = useCustomers('');
  const setStatus = useSetProjectStatus();
  const readOnly = useReadOnly();

  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 250);
  const [pending, setPending] = useState<Project | null>(null);

  const names = useMemo(
    () => Object.fromEntries((customers.data ?? []).map((customer) => [customer.id, customer.fullName])),
    [customers.data],
  );

  const years = useMemo(() => {
    const query = debounced.trim().toLowerCase();
    const rows = (archived.data ?? []).filter((project) => {
      if (!query) return true;
      const customer = names[project.customerId] ?? '';
      return project.name.toLowerCase().includes(query) || customer.toLowerCase().includes(query);
    });

    const buckets = new Map<string, Project[]>();
    for (const project of rows) {
      const year = (project.collectedAt ?? project.expectedDeliveryAt).slice(0, 4);
      const bucket = buckets.get(year);
      if (bucket) bucket.push(project);
      else buckets.set(year, [project]);
    }

    return [...buckets.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [archived.data, debounced, names]);

  const reopen = actionsFor('archived')[0];

  function confirmReopen() {
    const project = pending;
    if (!project) return;
    setPending(null);

    setStatus.mutate(
      { id: project.id, status: 'in_progress' },
      {
        onSuccess: () => toast.show({ message: `${project.name} reopened`, tone: 'success' }),
        onError: (error) =>
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(error).code],
            tone: 'danger',
            duration: 6000,
          }),
      },
    );
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back"
          onClick={() => goBack(navigate, '/projects')}
          style={{
            minHeight: layout.touchTarget,
            display: 'inline-flex',
            alignItems: 'center',
            alignSelf: 'flex-start',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Projects
          </AppText>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Archived</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Finished jobs, newest year first. Reopening puts a job back in progress.
          </AppText>
        </div>

        <SearchField
          value={term}
          onChangeText={setTerm}
          placeholder="Search archived jobs"
          accessibilityLabel="Search archived jobs"
        />

        {archived.isLoading ? (
          <SkeletonList rows={3} />
        ) : archived.isError ? (
          <EmptyState
            tone="error"
            icon={<ProjectsIcon size={26} color={colors.danger} />}
            title="Could not load the archive"
            description={repositoryErrorCopy[toRepositoryError(archived.error).code]}
            actionLabel="Try again"
            onAction={() => void archived.refetch()}
          />
        ) : years.length === 0 ? (
          <EmptyState
            icon={<ProjectsIcon size={26} color={colors.primary} />}
            title={debounced.trim() ? 'No matches' : 'Nothing archived'}
            description={
              debounced.trim()
                ? `No archived job matches “${debounced.trim()}”.`
                : 'Jobs you archive after delivery are filed here by year.'
            }
          />
        ) : (
          years.map(([year, rows]) => (
            <div key={year} style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <AppText variant="h3">{year}</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {rows.length}
                </AppText>
              </div>
              {rows.map((project) => (
                <Card
                  key={project.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: layout.rowHeight }}
                >
                  <button
                    type="button"
                    className="dioks-row-btn"
                    aria-label={`Open ${project.name}`}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: spacing.xxs,
                      background: 'none',
                      border: 'none',
                      borderRadius: 8,
                      padding: spacing.xs,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <AppText variant="label" numberOfLines={1}>
                      {project.name}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                      {names[project.customerId] ?? 'Customer'} ·{' '}
                      {project.collectedAt
                        ? `collected ${formatShortDate(project.collectedAt)}`
                        : `due ${formatShortDate(project.expectedDeliveryAt)}`}
                    </AppText>
                  </button>
                  <button
                    type="button"
                    className="dioks-row-btn"
                    aria-label={`Reopen ${project.name}`}
                    disabled={readOnly}
                    onClick={() => setPending(project)}
                    style={{
                      minHeight: layout.touchTarget - 4,
                      display: 'inline-flex',
                      alignItems: 'center',
                      paddingLeft: spacing.sm,
                      paddingRight: spacing.sm,
                      backgroundColor: colors.primaryTint,
                      borderRadius: 8,
                      border: 'none',
                      cursor: readOnly ? 'not-allowed' : 'pointer',
                      opacity: readOnly ? 0.4 : 1,
                      flexShrink: 0,
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      Reopen
                    </AppText>
                  </button>
                  <button
                    type="button"
                    aria-label={`View ${project.name}`}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    style={{
                      minHeight: layout.touchTarget - 4,
                      minWidth: 28,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <ChevronRightIcon size={16} color={colors.inkSubtle} />
                  </button>
                </Card>
              ))}
            </div>
          ))
        )}
      </Screen>

      <ConfirmDialog
        visible={pending !== null}
        title={reopen.confirm?.title ?? 'Reopen this job?'}
        message={reopen.confirm?.message ?? ''}
        confirmLabel={reopen.confirm?.confirmLabel ?? 'Reopen job'}
        loading={setStatus.isPending}
        onCancel={() => setPending(null)}
        onConfirm={confirmReopen}
      />
    </div>
  );
}
