import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SearchField } from '@/components/ui/SearchField';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  ChevronRightIcon,
  CommunityIcon,
  PinIcon,
  PlusIcon,
  UserPlusIcon,
} from '@/components/ui/icons';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type Community,
  type DiscoverableTailor,
} from '@/data';
import { CreateCommunitySheet } from '@/features/community/CreateCommunitySheet';
import { JoinByCodeSheet } from '@/features/community/JoinByCodeSheet';
import {
  useCommunities,
  useCommunityInvites,
  useJoinCommunity,
  useSendCommunityInvite,
  useTailorDirectory,
} from '@/features/community/queries';
import { useBusiness } from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { formatPhoneDisplay } from '@/lib/phone';
import { colors, layout, radius, spacing } from '@/theme';

type CommunityTab = 'mine' | 'discover' | 'directory';

function purposeLabel(purpose: Community['purpose']): string {
  if (purpose === 'official') return 'Official updates';
  if (purpose === 'cooperative') return 'Cooperative & loans';
  return 'Local group';
}

export function CommunityPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const readOnly = useReadOnly();

  const businessQuery = useBusiness();
  const communitiesQuery = useCommunities();
  const invitesQuery = useCommunityInvites();
  const joinCommunity = useJoinCommunity();
  const sendInvite = useSendCommunityInvite();

  const [tab, setTab] = useState<CommunityTab>('mine');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [invitingTailor, setInvitingTailor] = useState<DiscoverableTailor | null>(null);

  const directoryQuery = useTailorDirectory(query);

  const myBusinessId = businessQuery.data?.id ?? '';
  const allCommunities = communitiesQuery.data ?? [];

  const { myCommunities, discoverCommunities } = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matchesQuery = (c: Community) => {
      if (!needle) return true;
      return (
        c.name.toLowerCase().includes(needle) ||
        c.area.toLowerCase().includes(needle) ||
        c.description.toLowerCase().includes(needle) ||
        c.inviteCode.toLowerCase().includes(needle)
      );
    };

    const mine: Community[] = [];
    const discover: Community[] = [];
    for (const item of allCommunities) {
      if (!matchesQuery(item)) continue;
      if (item.members.some((m) => m.businessId === myBusinessId)) {
        mine.push(item);
      } else {
        discover.push(item);
      }
    }
    return { myCommunities: mine, discoverCommunities: discover };
  }, [allCommunities, myBusinessId, query]);

  const joinedForInvites = useMemo(
    () =>
      allCommunities.filter(
        (c) => c.purpose !== 'official' && c.members.some((m) => m.businessId === myBusinessId),
      ),
    [allCommunities, myBusinessId],
  );

  const pendingInvites = useMemo(
    () =>
      (invitesQuery.data ?? []).filter(
        (inv) => inv.invitedBusinessId === myBusinessId && inv.status === 'pending',
      ),
    [invitesQuery.data, myBusinessId],
  );

  function handleJoin(community: Community) {
    if (community.joinMode === 'invite_only') {
      const hasInvite = pendingInvites.some((inv) => inv.communityId === community.id);
      if (!hasInvite) {
        setCodeOpen(true);
        return;
      }
    }
    joinCommunity.mutate(community.id, {
      onSuccess: (joined) => {
        toast.show({ message: `Joined ${joined.name}`, tone: 'success' });
        navigate(`/community/${joined.id}`);
      },
      onError: (caught) => {
        toast.show({
          message: repositoryErrorCopy[toRepositoryError(caught).code],
          tone: 'danger',
        });
      },
    });
  }

  function handleSendDirectoryInvite(community: Community) {
    if (!invitingTailor) return;
    sendInvite.mutate(
      { communityId: community.id, targetBusinessId: invitingTailor.businessId },
      {
        onSuccess: () => {
          toast.show({
            message: `Invited ${invitingTailor.studioName} to ${community.name}`,
            tone: 'success',
          });
          setInvitingTailor(null);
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

  const error = communitiesQuery.isError
    ? repositoryErrorCopy[toRepositoryError(communitiesQuery.error).code]
    : null;

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        {/* Header Bar */}
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <button
            type="button"
            aria-label="Go back"
            onClick={() => goBack(navigate, '/more')}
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
              ← Back
            </AppText>
          </button>

          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            {!readOnly ? (
              <Button
                label="Join code"
                variant="secondary"
                fullWidth={false}
                onPress={() => setCodeOpen(true)}
                style={{
                  minHeight: 40,
                  paddingLeft: spacing.sm + 4,
                  paddingRight: spacing.sm + 4,
                  whiteSpace: 'nowrap',
                }}
              />
            ) : null}
            {!readOnly ? (
              <Button
                label="Create"
                fullWidth={false}
                icon={<PlusIcon size={15} color={colors.white} />}
                onPress={() => setCreateOpen(true)}
                style={{
                  minHeight: 40,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  whiteSpace: 'nowrap',
                }}
              />
            ) : null}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Tailor community</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Local groups, cooperatives for MSME loans, and official tailoring updates.
          </AppText>
        </div>

        {readOnly ? (
          <ReadOnlyBanner
            onRenew={() => navigate('/settings/subscription')}
            message="Communities stay readable. Renew your plan to send messages, join groups, or invite tailors."
          />
        ) : null}

        {/* Pending Invites received by this studio */}
        {pendingInvites.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {pendingInvites.map((invite) => {
              const target = allCommunities.find((c) => c.id === invite.communityId);
              return (
                <Card key={invite.id} accent="gold" style={{ gap: spacing.sm }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="caption" color={colors.warning} weight="semiBold">
                      Community invitation
                    </AppText>
                    <AppText variant="label" weight="semiBold">
                      {invite.communityName}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      {invite.invitedByStudioName} invited your studio to join
                      {target ? ` · ${target.area}` : ''}.
                    </AppText>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
                    <Button
                      label="Accept & join"
                      fullWidth={false}
                      disabled={readOnly || joinCommunity.isPending}
                      onPress={() => {
                        if (target) handleJoin(target);
                      }}
                      style={{ minHeight: 40, paddingLeft: spacing.md, paddingRight: spacing.md }}
                    />
                    {target ? (
                      <Button
                        label="Preview"
                        variant="secondary"
                        fullWidth={false}
                        onPress={() => navigate(`/community/${target.id}`)}
                        style={{ minHeight: 40, paddingLeft: spacing.md, paddingRight: spacing.md }}
                      />
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        ) : null}

        <SegmentedTabs<CommunityTab>
          accessibilityLabel="Community section"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'mine', label: 'My groups', count: myCommunities.length },
            { value: 'discover', label: 'Discover', count: discoverCommunities.length },
            { value: 'directory', label: 'Directory', count: directoryQuery.data?.length },
          ]}
        />

        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={
            tab === 'directory'
              ? 'Search tailors by studio name, area (Ikorodu) or social handle'
              : 'Search communities or areas (e.g. Ikorodu, Lekki, loan)'
          }
        />

        {communitiesQuery.isLoading ? (
          <SkeletonList rows={3} />
        ) : error ? (
          <EmptyState
            tone="error"
            icon={<CommunityIcon size={26} color={colors.danger} />}
            title="Could not load communities"
            description={error}
            actionLabel="Try again"
            onAction={() => void communitiesQuery.refetch()}
          />
        ) : tab === 'mine' ? (
          myCommunities.length === 0 ? (
            <EmptyState
              icon={<CommunityIcon size={26} color={colors.primary} />}
              title={query ? 'No matching groups' : 'You have not joined a group yet'}
              description="Discover local groups and cooperatives, enter an invite code, or create your own."
              actionLabel="Browse communities"
              onAction={() => setTab('discover')}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              {myCommunities.map((community) => (
                <Card
                  key={community.id}
                  tone={community.purpose === 'official' ? 'brand' : 'default'}
                  onPress={() => navigate(`/community/${community.id}`)}
                  style={{ gap: spacing.xs }}
                >
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                    <AppText variant="label" weight="bold" style={{ flex: 1 }} numberOfLines={1}>
                      {community.name}
                    </AppText>
                    <ChevronRightIcon size={16} color={colors.inkSubtle} />
                  </div>

                  <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                    {community.area} · {purposeLabel(community.purpose)} · {community.members.length}{' '}
                    {community.members.length === 1 ? 'member' : 'members'}
                  </AppText>

                  {community.pinnedNotice ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: spacing.xs,
                        paddingTop: 2,
                      }}
                    >
                      <PinIcon size={13} color={colors.primary} />
                      <AppText variant="caption" weight="semiBold" color={colors.primaryDeep} numberOfLines={1} style={{ flex: 1 }}>
                        {community.pinnedNotice.title}
                      </AppText>
                    </div>
                  ) : null}

                  {community.lastMessagePreview ? (
                    <AppText variant="caption" color={colors.inkSubtle} numberOfLines={2}>
                      {community.lastMessagePreview}
                      {community.lastMessageAt ? ` · ${formatShortDate(community.lastMessageAt)}` : ''}
                    </AppText>
                  ) : null}
                </Card>
              ))}
            </div>
          )
        ) : tab === 'discover' ? (
          discoverCommunities.length === 0 ? (
            <EmptyState
              icon={<CommunityIcon size={26} color={colors.primary} />}
              title={query ? 'No communities found' : 'You have joined all listed communities'}
              description="Start a new community for tailors in your area or cooperative."
              actionLabel={readOnly ? undefined : 'Create community'}
              onAction={readOnly ? undefined : () => setCreateOpen(true)}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              {discoverCommunities.map((community) => {
                const isInviteOnly = community.joinMode === 'invite_only';
                return (
                  <Card key={community.id} style={{ gap: spacing.sm }}>
                    <button
                      type="button"
                      onClick={() => navigate(`/community/${community.id}`)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <AppText variant="label" weight="bold">
                        {community.name}
                      </AppText>
                      <AppText variant="caption" color={colors.inkMuted}>
                        {community.area} · {purposeLabel(community.purpose)} · {community.members.length}{' '}
                        {community.members.length === 1 ? 'member' : 'members'}
                        {isInviteOnly ? ' · Invite code required' : ''}
                      </AppText>
                      <AppText variant="caption" color={colors.inkSubtle} numberOfLines={2}>
                        {community.description}
                      </AppText>
                    </button>

                    {community.pinnedNotice ? (
                      <div
                        style={{
                          padding: `${spacing.xs + 2}px ${spacing.sm + 2}px`,
                          borderRadius: radius.sm,
                          backgroundColor: colors.surfaceMuted,
                          display: 'flex',
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: spacing.xs,
                        }}
                      >
                        <PinIcon size={13} color={colors.primary} />
                        <AppText variant="caption" color={colors.inkMuted} numberOfLines={1} style={{ flex: 1 }}>
                          {community.pinnedNotice.title}
                        </AppText>
                      </div>
                    ) : null}

                    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                      <Button
                        label={isInviteOnly ? 'Enter invite code' : 'Join group'}
                        variant={isInviteOnly ? 'secondary' : 'primary'}
                        fullWidth={false}
                        disabled={readOnly || joinCommunity.isPending}
                        onPress={() => handleJoin(community)}
                        style={{ minHeight: 40, paddingLeft: spacing.md, paddingRight: spacing.md }}
                      />
                      <Button
                        label="Open"
                        variant="ghost"
                        fullWidth={false}
                        onPress={() => navigate(`/community/${community.id}`)}
                        style={{ minHeight: 40, paddingLeft: spacing.sm, paddingRight: spacing.sm }}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {!businessQuery.data?.discoverableInDirectory ? (
              <Card tone="muted" style={{ gap: spacing.xs }}>
                <AppText variant="label" weight="semiBold">
                  Your studio is currently hidden
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Turn on directory visibility in your Business profile if you want nearby local groups and cooperatives to find and invite you.
                </AppText>
                <div style={{ alignSelf: 'flex-start', paddingTop: 2 }}>
                  <Button
                    label="Open Business profile"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => navigate('/settings/business')}
                    style={{ minHeight: 38, paddingLeft: spacing.md, paddingRight: spacing.md }}
                  />
                </div>
              </Card>
            ) : (
              <AppText variant="caption" color={colors.inkMuted}>
                Only tailors who opted in appear below. Tap Invite to bring a studio into your group or cooperative.
              </AppText>
            )}

            {(directoryQuery.data ?? []).length === 0 ? (
              <EmptyState
                icon={<CommunityIcon size={26} color={colors.primary} />}
                title="No tailors matched"
                description="Try searching another area like Ikorodu, Yaba, Surulere, or Abuja."
              />
            ) : (
              (directoryQuery.data ?? []).map((tailor) => (
                <Card
                  key={tailor.businessId}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}
                >
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="label" weight="semiBold" numberOfLines={1}>
                      {tailor.studioName}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                      {[
                        tailor.area,
                        tailor.instagram,
                        tailor.whatsappNumber ? formatPhoneDisplay(tailor.whatsappNumber) : undefined,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </AppText>
                    {tailor.specialty ? (
                      <AppText variant="caption" color={colors.inkSubtle} numberOfLines={1}>
                        {tailor.specialty}
                      </AppText>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    disabled={readOnly || joinedForInvites.length === 0}
                    onClick={() => setInvitingTailor(tailor)}
                    style={{
                      minHeight: 40,
                      paddingLeft: spacing.sm + 4,
                      paddingRight: spacing.sm + 4,
                      borderRadius: radius.md,
                      border: `1px solid ${colors.primary}`,
                      backgroundColor: colors.primaryTint,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: readOnly || joinedForInvites.length === 0 ? 'not-allowed' : 'pointer',
                      opacity: readOnly || joinedForInvites.length === 0 ? 0.5 : 1,
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <UserPlusIcon size={14} color={colors.primaryDeep} />
                    <AppText variant="caption" weight="semiBold" color={colors.primaryDeep}>
                      Invite
                    </AppText>
                  </button>
                </Card>
              ))
            )}
          </div>
        )}
      </Screen>

      <CreateCommunitySheet
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultArea={businessQuery.data?.address}
        onCreated={(created) => navigate(`/community/${created.id}`)}
      />

      <JoinByCodeSheet
        visible={codeOpen}
        onClose={() => setCodeOpen(false)}
        onJoined={(joined) => navigate(`/community/${joined.id}`)}
      />

      {/* Choose which community to invite a Tailor Directory studio into */}
      <Sheet
        visible={invitingTailor !== null}
        onClose={() => setInvitingTailor(null)}
        title={invitingTailor ? `Invite ${invitingTailor.studioName}` : 'Invite tailor'}
        subtitle="Select which of your groups or cooperatives to invite this studio to."
        footer={<Button label="Cancel" variant="secondary" onPress={() => setInvitingTailor(null)} />}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          {joinedForInvites.map((community) => {
            const alreadyIn = community.members.some(
              (m) => m.businessId === invitingTailor?.businessId,
            );
            return (
              <button
                key={community.id}
                type="button"
                disabled={alreadyIn || sendInvite.isPending}
                onClick={() => handleSendDirectoryInvite(community)}
                style={{
                  minHeight: 54,
                  padding: `${spacing.sm}px ${spacing.md}px`,
                  borderRadius: radius.md,
                  border: `1px solid ${colors.hairline}`,
                  backgroundColor: colors.surfaceMuted,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.sm,
                  textAlign: 'left',
                  cursor: alreadyIn ? 'default' : 'pointer',
                  opacity: alreadyIn ? 0.6 : 1,
                }}
              >
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="label" numberOfLines={1}>
                    {community.name}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                    {community.area} · Code {community.inviteCode}
                  </AppText>
                </div>
                <AppText variant="caption" weight="semiBold" color={alreadyIn ? colors.inkMuted : colors.primary}>
                  {alreadyIn ? 'Already member' : 'Send invite'}
                </AppText>
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}
