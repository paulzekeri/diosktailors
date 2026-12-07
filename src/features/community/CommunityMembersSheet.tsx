import { useMemo, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { SearchField } from '@/components/ui/SearchField';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { MessageCircleIcon, UserPlusIcon } from '@/components/ui/icons';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type Community,
  type CommunityInvite,
} from '@/data';
import {
  useCommunityInvites,
  useSendCommunityInvite,
  useTailorDirectory,
} from '@/features/community/queries';
import { formatInviteWhatsAppMessage } from '@/features/community/validation';
import { copyText } from '@/lib/clipboard';
import { openExternalUrl } from '@/lib/navigation';
import { formatPhoneDisplay } from '@/lib/phone';
import { colors, radius, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  community: Community;
  myStudioName: string;
  readOnly?: boolean;
};

type SheetTab = 'members' | 'invite';

export function CommunityMembersSheet({ visible, onClose, community, myStudioName, readOnly = false }: Props) {
  const toast = useToast();
  const [tab, setTab] = useState<SheetTab>('members');
  const [query, setQuery] = useState('');

  const directoryQuery = useTailorDirectory(query);
  const invitesQuery = useCommunityInvites();
  const sendInvite = useSendCommunityInvite();

  const memberIds = useMemo(
    () => new Set(community.members.map((m) => m.businessId)),
    [community.members],
  );

  const invitedIds = useMemo(() => {
    const list: CommunityInvite[] = invitesQuery.data ?? [];
    return new Set(
      list
        .filter((inv) => inv.communityId === community.id)
        .map((inv) => inv.invitedBusinessId),
    );
  }, [invitesQuery.data, community.id]);

  async function handleCopyCode() {
    const ok = await copyText(community.inviteCode);
    toast.show(
      ok
        ? { message: `Invite code ${community.inviteCode} copied`, tone: 'success' }
        : { message: `Code: ${community.inviteCode}`, duration: 5000 },
    );
  }

  function handleShareWhatsApp() {
    const text = formatInviteWhatsAppMessage({
      communityName: community.name,
      area: community.area,
      inviteCode: community.inviteCode,
      senderStudio: myStudioName,
    });
    openExternalUrl(`https://wa.me/?text=${encodeURIComponent(text)}`);
  }

  function handleInviteTailor(businessId: string, studioName: string) {
    sendInvite.mutate(
      { communityId: community.id, targetBusinessId: businessId },
      {
        onSuccess: () => {
          toast.show({ message: `Invite sent to ${studioName}`, tone: 'success' });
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
      title="Members & invites"
      subtitle={`${community.members.length} ${community.members.length === 1 ? 'studio' : 'studios'} · Invite code ${community.inviteCode}`}
      footer={<Button label="Done" variant="secondary" onPress={onClose} />}
    >
      {/* Shareable Invite Code Strip */}
      <div
        style={{
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.primaryTint,
          border: `1px solid ${colors.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: spacing.sm,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <AppText variant="caption" color={colors.primaryDeep}>
              Group invite code
            </AppText>
            <AppText variant="h3" weight="bold" style={{ letterSpacing: 1.2, userSelect: 'text' }}>
              {community.inviteCode}
            </AppText>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            style={{
              minHeight: 38,
              paddingLeft: spacing.md,
              paddingRight: spacing.md,
              borderRadius: radius.md,
              border: `1px solid ${colors.borderStrong}`,
              backgroundColor: colors.surface,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <AppText variant="caption" weight="semiBold" color={colors.ink}>
              Copy code
            </AppText>
          </button>
        </div>

        <Button
          label="Invite tailor via WhatsApp"
          variant="whatsapp"
          icon={<MessageCircleIcon size={17} color={colors.white} />}
          onPress={handleShareWhatsApp}
        />
      </div>

      <SegmentedTabs<SheetTab>
        accessibilityLabel="Members or invite directory"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'members', label: 'Members', count: community.members.length },
          { value: 'invite', label: 'Invite tailors' },
        ]}
      />

      {tab === 'members' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          {community.members.map((member) => (
            <div
              key={member.businessId}
              style={{
                padding: `${spacing.sm + 2}px ${spacing.md}px`,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceMuted,
                border: `1px solid ${colors.hairline}`,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.sm,
              }}
            >
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="label" numberOfLines={1}>
                  {member.studioName}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                  {[
                    member.role === 'admin' ? 'Admin' : 'Member',
                    member.area,
                    member.instagram,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </div>
              {member.phone ? (
                <AppText variant="caption" color={colors.inkSubtle} tabular>
                  {formatPhoneDisplay(member.phone)}
                </AppText>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search by studio, area (e.g. Ikorodu) or handle"
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {(directoryQuery.data ?? []).map((tailor) => {
              const alreadyMember = memberIds.has(tailor.businessId);
              const alreadyInvited = invitedIds.has(tailor.businessId);
              return (
                <div
                  key={tailor.businessId}
                  style={{
                    padding: `${spacing.sm + 2}px ${spacing.md}px`,
                    borderRadius: radius.md,
                    backgroundColor: colors.surfaceMuted,
                    border: `1px solid ${colors.hairline}`,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: spacing.sm,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="label" numberOfLines={1}>
                      {tailor.studioName}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                      {[tailor.area, tailor.instagram, tailor.specialty].filter(Boolean).join(' · ')}
                    </AppText>
                  </div>

                  {alreadyMember ? (
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      Joined
                    </AppText>
                  ) : alreadyInvited ? (
                    <AppText variant="caption" weight="semiBold" color={colors.inkMuted}>
                      Invited
                    </AppText>
                  ) : (
                    <button
                      type="button"
                      disabled={readOnly || sendInvite.isPending}
                      onClick={() => handleInviteTailor(tailor.businessId, tailor.studioName)}
                      style={{
                        minHeight: 38,
                        paddingLeft: spacing.sm + 4,
                        paddingRight: spacing.sm + 4,
                        borderRadius: radius.md,
                        border: `1px solid ${colors.primary}`,
                        backgroundColor: colors.primaryTint,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: readOnly ? 'not-allowed' : 'pointer',
                        opacity: readOnly ? 0.5 : 1,
                        flexShrink: 0,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <UserPlusIcon size={14} color={colors.primaryDeep} />
                      <AppText variant="caption" weight="semiBold" color={colors.primaryDeep}>
                        Invite
                      </AppText>
                    </button>
                  )}
                </div>
              );
            })}

            {(directoryQuery.data ?? []).length === 0 ? (
              <AppText variant="caption" color={colors.inkMuted} center style={{ padding: spacing.md }}>
                No discoverable studios matched that search. Share the invite code {community.inviteCode} on WhatsApp instead.
              </AppText>
            ) : null}
          </div>
        </div>
      )}
    </Sheet>
  );
}
