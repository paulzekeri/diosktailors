import { useEffect, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError, type Community, type CommunityNoticeTag } from '@/data';
import { usePinCommunityNotice } from '@/features/community/queries';
import { validatePinNotice, type PinNoticeValues } from '@/features/community/validation';
import type { FieldErrors } from '@/lib/forms';
import { colors, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  community: Community;
};

export function PinNoticeSheet({ visible, onClose, community }: Props) {
  const toast = useToast();
  const pinNotice = usePinCommunityNotice();

  const [values, setValues] = useState<PinNoticeValues>({
    title: '',
    body: '',
    tag: 'loan',
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!visible) return;
    setValues({
      title: community.pinnedNotice?.title ?? '',
      body: community.pinnedNotice?.body ?? '',
      tag: community.pinnedNotice?.tag ?? (community.purpose === 'cooperative' ? 'loan' : 'update'),
    });
    setErrors({});
  }, [visible, community]);

  function handleSave() {
    const result = validatePinNotice(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    pinNotice.mutate(
      {
        communityId: community.id,
        title: result.data.title,
        body: result.data.body,
        tag: result.data.tag,
      },
      {
        onSuccess: () => {
          toast.show({ message: 'Pinned announcement updated', tone: 'success' });
          onClose();
        },
        onError: (caught) => {
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(caught).code],
            tone: 'danger',
          });
        },
      },
    );
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      dismissable={!pinNotice.isPending}
      title="Pin group announcement"
      subtitle="Keep government loan deadlines, cooperative meetings, or bulk-buy dates pinned at the top so chat never buries them."
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <Button label="Save pinned notice" loading={pinNotice.isPending} onPress={handleSave} />
          <Button label="Cancel" variant="ghost" disabled={pinNotice.isPending} onPress={onClose} />
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="caption" color={colors.inkMuted}>
          Notice category
        </AppText>
        <SegmentedTabs<CommunityNoticeTag>
          accessibilityLabel="Notice category"
          value={values.tag}
          onChange={(tag) => setValues((prev) => ({ ...prev, tag }))}
          options={[
            { value: 'loan', label: 'Loan' },
            { value: 'grant', label: 'Grant' },
            { value: 'meeting', label: 'Meeting' },
            { value: 'update', label: 'Update' },
          ]}
        />
      </div>

      <TextField
        label="Headline"
        value={values.title}
        onChangeText={(text) => {
          setValues((prev) => ({ ...prev, title: text }));
          if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
        }}
        placeholder="e.g. LSETF Tailoring Cooperative Form Deadline"
        error={errors.title}
        maxLength={90}
      />

      <TextField
        label="Details, venue, or requirements"
        value={values.body}
        onChangeText={(text) => {
          setValues((prev) => ({ ...prev, body: text }));
          if (errors.body) setErrors((prev) => ({ ...prev, body: undefined }));
        }}
        placeholder="Include required documents (NIN, business name, PDF statement), venue, or deadline."
        multiline
        numberOfLines={4}
        error={errors.body}
        maxLength={400}
      />
    </Sheet>
  );
}
