import { useEffect, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import type { Community } from '@/data';
import { useJoinCommunityByCode } from '@/features/community/queries';
import { colors, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onJoined?: (community: Community) => void;
};

export function JoinByCodeSheet({ visible, onClose, onJoined }: Props) {
  const toast = useToast();
  const joinByCode = useJoinCommunityByCode();

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!visible) return;
    setCode('');
    setError(undefined);
  }, [visible]);

  function handleJoin() {
    const trimmed = code.trim();
    if (trimmed.length < 4) {
      setError('Enter the invite code shared with you (e.g. IKD-COOP)');
      return;
    }

    joinByCode.mutate(trimmed, {
      onSuccess: (joined) => {
        toast.show({ message: `Joined ${joined.name}`, tone: 'success' });
        onClose();
        onJoined?.(joined);
      },
      onError: (caught) => {
        setError(
          caught instanceof Error && caught.message.includes('code')
            ? caught.message
            : 'No community matched that invite code. Check the spelling and try again.',
        );
      },
    });
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      dismissable={!joinByCode.isPending}
      title="Join with invite code"
      subtitle="Enter a community or cooperative code shared on WhatsApp or by a fellow tailor."
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <Button label="Join community" loading={joinByCode.isPending} onPress={handleJoin} />
          <Button label="Cancel" variant="ghost" disabled={joinByCode.isPending} onPress={onClose} />
        </div>
      }
    >
      <TextField
        label="Invite code"
        value={code}
        onChangeText={(text) => {
          setCode(text.toUpperCase());
          if (error) setError(undefined);
        }}
        placeholder="e.g. IKD-COOP or YABA-SEW"
        autoCapitalize="characters"
        error={error}
        onSubmitEditing={handleJoin}
      />
      <AppText variant="caption" color={colors.inkMuted}>
        Demo codes you can try: IKD-COOP (Ikorodu Tailors Cooperative) or YABA-SEW (invite-only bridal circle).
      </AppText>
    </Sheet>
  );
}
