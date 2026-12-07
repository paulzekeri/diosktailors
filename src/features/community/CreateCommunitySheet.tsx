import { useEffect, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type Community,
  type CommunityJoinMode,
  type CommunityPurpose,
} from '@/data';
import { useCreateCommunity } from '@/features/community/queries';
import { validateCreateCommunity, type CreateCommunityValues } from '@/features/community/validation';
import type { FieldErrors } from '@/lib/forms';
import { colors, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  defaultArea?: string;
  onCreated?: (community: Community) => void;
};

const EMPTY_FORM: CreateCommunityValues = {
  name: '',
  area: '',
  purpose: 'cooperative',
  joinMode: 'open',
  description: '',
};

export function CreateCommunitySheet({ visible, onClose, defaultArea, onCreated }: Props) {
  const toast = useToast();
  const create = useCreateCommunity();

  const [values, setValues] = useState<CreateCommunityValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!visible) return;
    setValues({
      ...EMPTY_FORM,
      area: defaultArea ?? '',
    });
    setErrors({});
  }, [visible, defaultArea]);

  function handleSave() {
    const result = validateCreateCommunity(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    create.mutate(result.data, {
      onSuccess: (created) => {
        toast.show({
          message: `Created ${created.name} · Code ${created.inviteCode}`,
          tone: 'success',
        });
        onClose();
        onCreated?.(created);
      },
      onError: (caught) => {
        toast.show({
          message: repositoryErrorCopy[toRepositoryError(caught).code],
          tone: 'danger',
        });
      },
    });
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      dismissable={!create.isPending}
      title="Create tailor community"
      subtitle="Start a local group or cooperative so tailors can connect, invite peers, and share loan or grant updates."
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <Button label="Create community" loading={create.isPending} onPress={handleSave} />
          <Button label="Cancel" variant="ghost" disabled={create.isPending} onPress={onClose} />
        </div>
      }
    >
      <TextField
        label="Community or cooperative name"
        value={values.name}
        onChangeText={(text) => {
          setValues((prev) => ({ ...prev, name: text }));
          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
        }}
        placeholder="e.g. Ikorodu Tailors Cooperative"
        error={errors.name}
        maxLength={60}
      />

      <TextField
        label="Location or area"
        value={values.area}
        onChangeText={(text) => {
          setValues((prev) => ({ ...prev, area: text }));
          if (errors.area) setErrors((prev) => ({ ...prev, area: undefined }));
        }}
        placeholder="e.g. Ikorodu, Lagos"
        error={errors.area}
        maxLength={60}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="caption" color={colors.inkMuted}>
          Community type
        </AppText>
        <SegmentedTabs<Exclude<CommunityPurpose, 'official'>>
          accessibilityLabel="Community type"
          value={values.purpose}
          onChange={(purpose) => setValues((prev) => ({ ...prev, purpose }))}
          options={[
            { value: 'cooperative', label: 'Cooperative / Loan' },
            { value: 'general', label: 'Local group' },
          ]}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="caption" color={colors.inkMuted}>
          Who can join
        </AppText>
        <SegmentedTabs<CommunityJoinMode>
          accessibilityLabel="Who can join"
          value={values.joinMode}
          onChange={(joinMode) => setValues((prev) => ({ ...prev, joinMode }))}
          options={[
            { value: 'open', label: 'Open to join' },
            { value: 'invite_only', label: 'Invite code only' },
          ]}
        />
      </div>

      <TextField
        label="What is this group for?"
        value={values.description}
        onChangeText={(text) => {
          setValues((prev) => ({ ...prev, description: text }));
          if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
        }}
        placeholder="e.g. Pooling local tailors for MSME equipment loans, bulk lining buys, and training."
        multiline
        numberOfLines={3}
        error={errors.description}
        maxLength={220}
      />
    </Sheet>
  );
}
