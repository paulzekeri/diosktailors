import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  CommunityIcon,
  PinIcon,
  SendIcon,
  UserPlusIcon,
} from '@/components/ui/icons';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type CommunityNoticeTag,
} from '@/data';
import { CommunityMembersSheet } from '@/features/community/CommunityMembersSheet';
import { JoinByCodeSheet } from '@/features/community/JoinByCodeSheet';
import { PinNoticeSheet } from '@/features/community/PinNoticeSheet';
import {
  useCommunity,
  useCommunityInvites,
  useCommunityMessages,
  useJoinCommunity,
  useLeaveCommunity,
  useSendCommunityMessage,
} from '@/features/community/queries';
import { useBusiness } from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { colors, fontFamily, layout, radius, spacing } from '@/theme';

const NOTICE_TAG_LABELS: Record<CommunityNoticeTag, string> = {
  loan: 'Loan notice',
  grant: 'Grant alert',
  meeting: 'Cooperative meeting',
  update: 'Pinned update',
};

function formatMessageTime(iso: string): string {
  const datePart = formatShortDate(iso);
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return datePart;
  const hours = `${parsed.getHours()}`.padStart(2, '0');
  const mins = `${parsed.getMinutes()}`.padStart(2, '0');
  return `${datePart} · ${hours}:${mins}`;
}

export function CommunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const readOnly = useReadOnly();

  const businessQuery = useBusiness();
  const communityQuery = useCommunity(id);
  const messagesQuery = useCommunityMessages(id);
  const invitesQuery = useCommunityInvites();

  const joinCommunity = useJoinCommunity();
  const leaveCommunity = useLeaveCommunity();
  const sendMessage = useSendCommunityMessage();

  const [draft, setDraft] = useState('');
  const [membersOpen, setMembersOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const myBusinessId = businessQuery.data?.id ?? '';
  const myStudioName = businessQuery.data?.businessName ?? 'Your studio';
  const community = communityQuery.data;
  const messages = messagesQuery.data ?? [];

  const myMembership = useMemo(
    () => community?.members.find((m) => m.businessId === myBusinessId),
    [community, myBusinessId],
  );
  const isMember = Boolean(myMembership);
  const isAdmin = myMembership?.role === 'admin';

  const hasInvite = useMemo(
    () =>
      Boolean(
        community &&
          (invitesQuery.data ?? []).some(
            (inv) => inv.communityId === community.id && inv.invitedBusinessId === myBusinessId,
          ),
      ),
    [invitesQuery.data, community, myBusinessId],
  );

  function handleJoin() {
    if (!community) return;
    if (community.joinMode === 'invite_only' && !hasInvite) {
      setCodeOpen(true);
      return;
    }
    joinCommunity.mutate(community.id, {
      onSuccess: () => toast.show({ message: `Joined ${community.name}`, tone: 'success' }),
      onError: (caught) =>
        toast.show({ message: repositoryErrorCopy[toRepositoryError(caught).code], tone: 'danger' }),
    });
  }

  function handleLeave() {
    if (!community) return;
    setConfirmLeave(false);
    leaveCommunity.mutate(community.id, {
      onSuccess: () => {
        toast.show({ message: `Left ${community.name}` });
        navigate('/community', { replace: true });
      },
      onError: (caught) =>
        toast.show({ message: repositoryErrorCopy[toRepositoryError(caught).code], tone: 'danger' }),
    });
  }

  function handleSend() {
    if (!community || !draft.trim() || !isMember || readOnly) return;
    const text = draft.trim();
    setDraft('');
    sendMessage.mutate(
      { communityId: community.id, body: text },
      {
        onError: (caught) => {
          setDraft(text);
          toast.show({ message: repositoryErrorCopy[toRepositoryError(caught).code], tone: 'danger' });
        },
      },
    );
  }

  const error = communityQuery.isError
    ? repositoryErrorCopy[toRepositoryError(communityQuery.error).code]
    : null;

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.md }} bottomPadding={spacing.lg}>
        {/* Top bar */}
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <button
            type="button"
            aria-label="Back to communities"
            onClick={() => goBack(navigate, '/community')}
            style={{
              minHeight: layout.touchTarget,
              display: 'inline-flex',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              ← Communities
            </AppText>
          </button>

          {community ? (
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <Button
                label={`Invite (${community.members.length})`}
                variant="secondary"
                fullWidth={false}
                icon={<UserPlusIcon size={14} color={colors.ink} />}
                onPress={() => setMembersOpen(true)}
                style={{
                  minHeight: 40,
                  paddingLeft: spacing.sm + 4,
                  paddingRight: spacing.sm + 4,
                  whiteSpace: 'nowrap',
                }}
              />
              {isMember && community.purpose !== 'official' && !readOnly ? (
                <Button
                  label="Leave"
                  variant="ghost"
                  fullWidth={false}
                  onPress={() => setConfirmLeave(true)}
                  style={{
                    minHeight: 40,
                    paddingLeft: spacing.sm,
                    paddingRight: spacing.sm,
                    whiteSpace: 'nowrap',
                  }}
                />
              ) : null}
            </div>
          ) : null}
        </div>

        {communityQuery.isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            <Skeleton height={96} />
            <SkeletonList rows={4} />
          </div>
        ) : error || !community ? (
          <EmptyState
            tone="error"
            icon={<CommunityIcon size={26} color={colors.danger} />}
            title="Could not open community"
            description={error ?? 'This community may no longer exist.'}
            actionLabel="Back to communities"
            onAction={() => navigate('/community')}
          />
        ) : (
          <>
            {/* Community Header */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
              <AppText variant="h2">{community.name}</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {community.area} · {community.members.length}{' '}
                {community.members.length === 1 ? 'member' : 'members'} · Invite code {community.inviteCode}
              </AppText>
              <AppText variant="caption" color={colors.inkSubtle}>
                {community.description}
              </AppText>
            </div>

            {readOnly ? (
              <ReadOnlyBanner
                onRenew={() => navigate('/settings/subscription')}
                message="You can read group messages and pinned loan notices. Renew to post or invite tailors."
              />
            ) : null}

            {/* Pinned Loan / Cooperative Notice Card */}
            {community.pinnedNotice ? (
              <Card tone="brand" style={{ gap: spacing.xs }}>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <PinIcon size={14} color={colors.primaryDeep} />
                    <AppText variant="caption" weight="bold" color={colors.primaryDeep}>
                      {NOTICE_TAG_LABELS[community.pinnedNotice.tag]}
                    </AppText>
                  </div>
                  {isAdmin && !readOnly ? (
                    <button
                      type="button"
                      onClick={() => setPinOpen(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        minHeight: 28,
                      }}
                    >
                      <AppText variant="caption" weight="semiBold" color={colors.primary}>
                        Update notice
                      </AppText>
                    </button>
                  ) : null}
                </div>
                <AppText variant="label" weight="bold">
                  {community.pinnedNotice.title}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {community.pinnedNotice.body}
                </AppText>
                <AppText variant="caption" color={colors.inkSubtle}>
                  Pinned by {community.pinnedNotice.authorName} · {formatShortDate(community.pinnedNotice.createdAt)}
                </AppText>
              </Card>
            ) : isAdmin && !readOnly ? (
              <Card tone="muted" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="label">Pin loan or cooperative info</AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Keep key dates or loan steps pinned above group messages.
                  </AppText>
                </div>
                <Button
                  label="Pin notice"
                  variant="secondary"
                  fullWidth={false}
                  onPress={() => setPinOpen(true)}
                  style={{ minHeight: 38, paddingLeft: spacing.md, paddingRight: spacing.md }}
                />
              </Card>
            ) : null}

            {/* Join CTA for non-members */}
            {!isMember ? (
              <Card accent="gold" style={{ gap: spacing.sm }}>
                <AppText variant="label" weight="semiBold">
                  {community.joinMode === 'invite_only' && !hasInvite
                    ? 'Invite-only community'
                    : 'Join this community'}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {community.joinMode === 'invite_only' && !hasInvite
                    ? 'Enter the invite code shared by a member to join the conversation and invite peers.'
                    : 'Join to message other tailors, receive loan alerts, and invite colleagues.'}
                </AppText>
                <Button
                  label={community.joinMode === 'invite_only' && !hasInvite ? 'Enter invite code' : 'Join community'}
                  disabled={readOnly}
                  loading={joinCommunity.isPending}
                  onPress={handleJoin}
                />
              </Card>
            ) : null}

            {/* Message Feed */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              {messages.length === 0 ? (
                <EmptyState
                  icon={<CommunityIcon size={24} color={colors.primary} />}
                  title="No messages yet"
                  description="Say hello to the group or share a cooperative update."
                />
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderBusinessId === myBusinessId;
                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isMine ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          maxWidth: '88%',
                          padding: `${spacing.sm + 2}px ${spacing.md}px`,
                          borderRadius: radius.md,
                          backgroundColor: isMine ? colors.primaryTint : colors.surface,
                          border: `1px solid ${isMine ? colors.border : colors.hairline}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                          <AppText
                            variant="caption"
                            weight="bold"
                            color={isMine ? colors.primaryDeep : colors.ink}
                          >
                            {isMine ? 'You' : msg.senderStudioName}
                            {msg.senderRole === 'admin' ? ' · Admin' : ''}
                          </AppText>
                          <AppText variant="caption" color={colors.inkSubtle} tabular>
                            {formatMessageTime(msg.createdAt)}
                          </AppText>
                        </div>
                        <AppText variant="body" color={colors.ink} style={{ whiteSpace: 'pre-wrap' }}>
                          {msg.body}
                        </AppText>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </Screen>

      {/* Bottom Message Composer */}
      {community && isMember && !readOnly ? (
        <div
          style={{
            borderTop: `1px solid ${colors.border}`,
            backgroundColor: colors.surface,
            paddingTop: spacing.sm,
            paddingBottom: `calc(${spacing.sm}px + env(safe-area-inset-bottom, 0px))`,
            paddingLeft: layout.gutter,
            paddingRight: layout.gutter,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
          }}
        >
          <input
            type="text"
            aria-label="Message community"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Message ${community.name}...`}
            maxLength={500}
            style={{
              flex: 1,
              minHeight: 44,
              paddingLeft: spacing.md,
              paddingRight: spacing.md,
              borderRadius: radius.full,
              border: `1px solid ${colors.borderStrong}`,
              backgroundColor: colors.surfaceWell,
              color: colors.ink,
              fontFamily: fontFamily.regular,
              fontSize: 15,
              outline: 'none',
            }}
          />
          <button
            type="button"
            aria-label="Send message"
            disabled={!draft.trim() || sendMessage.isPending}
            onClick={handleSend}
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.full,
              border: 'none',
              backgroundColor: colors.primary,
              opacity: !draft.trim() || sendMessage.isPending ? 0.45 : 1,
              cursor: !draft.trim() || sendMessage.isPending ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <SendIcon size={18} color={colors.white} />
          </button>
        </div>
      ) : null}

      {community ? (
        <>
          <CommunityMembersSheet
            visible={membersOpen}
            onClose={() => setMembersOpen(false)}
            community={community}
            myStudioName={myStudioName}
            readOnly={readOnly}
          />
          <PinNoticeSheet
            visible={pinOpen}
            onClose={() => setPinOpen(false)}
            community={community}
          />
        </>
      ) : null}

      <JoinByCodeSheet
        visible={codeOpen}
        onClose={() => setCodeOpen(false)}
      />

      <ConfirmDialog
        visible={confirmLeave}
        title={`Leave ${community?.name ?? 'community'}?`}
        message="You can rejoin anytime using the community list or invite code."
        confirmLabel="Leave group"
        destructive
        loading={leaveCommunity.isPending}
        onConfirm={handleLeave}
        onCancel={() => setConfirmLeave(false)}
      />
    </div>
  );
}
