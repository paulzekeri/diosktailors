import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { ProjectsIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError, type Attachment } from '@/data';
import {
  ATTACHMENT_LIMIT,
  addAttachment,
  attachmentCountLabel,
  buildAttachment,
  canAddAttachment,
  nextSort,
  removeAttachment,
  setAttachmentCaption,
} from '@/features/projects/attachments';
import { useProject, useUpdateProject } from '@/features/projects/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { imageErrorCopy, pickImage, takePhoto } from '@/lib/image';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Attachments grid with add (library/camera), caption and delete-one.
 */
export function AttachmentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const project = useProject(id);
  const update = useUpdateProject(id ?? '');
  const readOnly = useReadOnly();

  const [selected, setSelected] = useState<Attachment | null>(null);
  const [caption, setCaption] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [picking, setPicking] = useState(false);

  const attachments = project.data?.attachments ?? [];
  const full = !canAddAttachment(attachments.length);

  function persist(next: Attachment[], message?: string) {
    update.mutate(
      { attachments: next },
      {
        onSuccess: () => {
          if (message) toast.show({ message, tone: 'success' });
        },
        onError: (error) =>
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(error).code],
            tone: 'danger',
            duration: 6000,
          }),
      },
    );
  }

  async function add(source: 'library' | 'camera') {
    if (full) {
      toast.show({ message: `That is the limit — ${ATTACHMENT_LIMIT} attachments per job.` });
      return;
    }

    try {
      setPicking(true);
      const picked =
        source === 'camera'
          ? await takePhoto({ maxWidth: 1200 })
          : await pickImage({ maxWidth: 1200, allowsEditing: false });
      if (!picked) return;

      const attachment = buildAttachment(
        { uri: picked.uri, width: picked.width, height: picked.height, kind: 'photo' },
        nextSort(attachments),
      );
      persist(addAttachment(attachments, attachment));
    } catch (caught) {
      const code = caught instanceof Error && caught.message === 'permission_denied' ? 'permission_denied' : 'unknown';
      toast.show({ message: imageErrorCopy[code], tone: 'danger', duration: 6000 });
    } finally {
      setPicking(false);
    }
  }

  if (readOnly) return <PaywallNotice backTo={`/projects/${id ?? ''}`} />;

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back to the job"
          onClick={() => goBack(navigate, `/projects/${id}`)}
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
            ← {project.data?.name ?? 'Job'}
          </AppText>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Attachments</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            {project.isLoading
              ? 'Loading…'
              : `${attachmentCountLabel(attachments.length)} · up to ${ATTACHMENT_LIMIT}, compressed before saving`}
          </AppText>
        </div>

        <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
          <Button
            label="Add photo"
            loading={picking}
            disabled={full}
            onPress={() => void add('library')}
            fullWidth={false}
          />
          <Button
            label="Take photo"
            variant="secondary"
            disabled={picking || full}
            onPress={() => void add('camera')}
            fullWidth={false}
          />
        </div>

        {project.isLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: spacing.sm }}>
            <Skeleton height={150} round={radius.md} />
            <Skeleton height={150} round={radius.md} />
          </div>
        ) : attachments.length === 0 ? (
          <EmptyState
            icon={<ProjectsIcon size={26} color={colors.primary} />}
            title="No photos yet"
            description="Add design references, fabric shots or the customer's WhatsApp screenshot. Tap a photo later to caption or remove it."
            actionLabel="Add photo"
            onAction={() => void add('library')}
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: spacing.sm }}>
            {attachments.map((attachment) => (
              <button
                key={attachment.id}
                type="button"
                aria-label={attachment.caption ?? 'Photo'}
                onClick={() => {
                  setSelected(attachment);
                  setCaption(attachment.caption ?? '');
                }}
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '1 / 1',
                  borderRadius: radius.md,
                  overflow: 'hidden',
                  backgroundColor: colors.surfaceMuted,
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                }}
              >
                <img
                  src={attachment.url}
                  alt={attachment.caption ?? 'Job photo'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                {attachment.caption ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      paddingLeft: spacing.sm,
                      paddingRight: spacing.sm,
                      paddingTop: spacing.xs,
                      paddingBottom: spacing.xs,
                      backgroundColor: 'rgba(20,17,15,0.55)',
                      textAlign: 'left',
                    }}
                  >
                    <AppText variant="caption" color={colors.white} numberOfLines={1}>
                      {attachment.caption}
                    </AppText>
                  </div>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </Screen>

      <Sheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
        title="Photo"
        subtitle={selected?.caption ? 'Edit the caption or remove it' : 'Add a caption so the job reads clearly later'}
        footer={
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            <Button
              label="Save caption"
              loading={update.isPending}
              onPress={() => {
                if (!selected) return;
                persist(setAttachmentCaption(attachments, selected.id, caption), 'Caption saved');
                setSelected(null);
              }}
            />
            <Button label="Remove photo" variant="danger" onPress={() => setConfirmRemove(true)} />
          </div>
        }
      >
        <TextField
          label="Caption"
          value={caption}
          onChangeText={setCaption}
          placeholder="Ivory satin, beaded bodice"
          maxLength={120}
        />
      </Sheet>

      <ConfirmDialog
        visible={confirmRemove}
        title="Remove this photo?"
        message="It disappears from the job. Measurements and status history are untouched."
        confirmLabel="Remove photo"
        destructive
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => {
          if (!selected) return;
          setConfirmRemove(false);
          persist(removeAttachment(attachments, selected.id), 'Photo removed');
          setSelected(null);
        }}
      />
    </div>
  );
}
