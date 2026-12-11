/**
 * Subscription hooks and the read-only gate.
 *
 * `useReadOnly()` is the UI half of the repository's `subscription_expired`
 * rejection: every write screen renders a paywall notice when it is true, and
 * every write action disables. The data layer still refuses the write, so a
 * missed screen fails safe with a friendly error instead of a silent success.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repo, type PlanKey } from '@/data';
import { businessKeys, settingsKeys, subscriptionKeys } from '@/data/queryKeys';
import { resolvePlanKey } from '@/features/plans/entitlements';
import { subscriptionPhase, subscriptionReadOnly, type SubscriptionPhase } from '@/lib/subscription';

export function useSubscription() {
  return useQuery({ queryKey: subscriptionKeys.all, queryFn: () => repo.subscription.get() });
}

export function usePlanKey(): PlanKey {
  const subscription = useSubscription();
  return resolvePlanKey(subscription.data);
}

/** What is true now (a lapsed trial reads as `expired`), or `null` while loading. */
export function useSubscriptionPhase(): SubscriptionPhase | null {
  const subscription = useSubscription();
  return subscription.data ? subscriptionPhase(subscription.data) : null;
}

export function useReadOnly(): boolean {
  const subscription = useSubscription();
  return subscription.data ? subscriptionReadOnly(subscription.data) : false;
}

export function useRenewSubscription() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (options?: { useDoikCoins?: boolean; planKey?: PlanKey }) =>
      repo.subscription.renew(options),
    onSuccess: (renewed) => {
      client.setQueryData(subscriptionKeys.all, renewed);
      void client.invalidateQueries({ queryKey: subscriptionKeys.all });
      // The business card and preferences show plan-dependent copy & updated points.
      void client.invalidateQueries({ queryKey: businessKeys.all });
      void client.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

export function useTopUpPoints() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (amount: number) => repo.subscription.topUpPoints(amount),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: businessKeys.all });
      void client.invalidateQueries({ queryKey: subscriptionKeys.all });
      void client.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

