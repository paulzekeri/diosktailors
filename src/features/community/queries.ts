import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import {
  communityKeys,
  repo,
  type CommunityNoticeTag,
  type NewCommunityInput,
} from '@/data';

function invalidateCommunity(client: QueryClient, communityId?: string) {
  void client.invalidateQueries({ queryKey: communityKeys.all });
  if (communityId) {
    void client.invalidateQueries({ queryKey: communityKeys.detail(communityId) });
    void client.invalidateQueries({ queryKey: communityKeys.messages(communityId) });
  }
}

export function useCommunities() {
  return useQuery({
    queryKey: communityKeys.list(),
    queryFn: () => repo.community.list(),
  });
}

export function useCommunity(id: string | undefined) {
  return useQuery({
    queryKey: communityKeys.detail(id ?? ''),
    queryFn: () => repo.community.get(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useCommunityMessages(communityId: string | undefined) {
  return useQuery({
    queryKey: communityKeys.messages(communityId ?? ''),
    queryFn: () => repo.community.messages(communityId ?? ''),
    enabled: Boolean(communityId),
  });
}

export function useTailorDirectory(query = '') {
  return useQuery({
    queryKey: communityKeys.directory(query),
    queryFn: () => repo.community.directory(query),
  });
}

export function useCommunityInvites() {
  return useQuery({
    queryKey: communityKeys.invites(),
    queryFn: () => repo.community.invites(),
  });
}

export function useCreateCommunity() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewCommunityInput) => repo.community.create(input),
    onSuccess: (created) => invalidateCommunity(client, created.id),
  });
}

export function useJoinCommunity() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (communityId: string) => repo.community.join(communityId),
    onSuccess: (updated) => invalidateCommunity(client, updated.id),
  });
}

export function useJoinCommunityByCode() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => repo.community.joinByCode(code),
    onSuccess: (updated) => invalidateCommunity(client, updated.id),
  });
}

export function useLeaveCommunity() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (communityId: string) => repo.community.leave(communityId),
    onSuccess: (_void, communityId) => invalidateCommunity(client, communityId),
  });
}

export function useSendCommunityMessage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ communityId, body }: { communityId: string; body: string }) =>
      repo.community.sendMessage(communityId, body),
    onSuccess: (msg) => invalidateCommunity(client, msg.communityId),
  });
}

export function usePinCommunityNotice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      communityId,
      title,
      body,
      tag,
    }: {
      communityId: string;
      title: string;
      body: string;
      tag?: CommunityNoticeTag;
    }) => repo.community.pinNotice(communityId, { title, body, tag }),
    onSuccess: (updated) => invalidateCommunity(client, updated.id),
  });
}

export function useSendCommunityInvite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ communityId, targetBusinessId }: { communityId: string; targetBusinessId: string }) =>
      repo.community.sendInvite(communityId, targetBusinessId),
    onSuccess: (_inv, vars) => invalidateCommunity(client, vars.communityId),
  });
}
