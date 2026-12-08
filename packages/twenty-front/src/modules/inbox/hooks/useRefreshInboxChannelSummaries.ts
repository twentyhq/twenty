import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useRefreshInboxThreadViewCounts } from '@/inbox/hooks/useRefreshInboxThreadViewCounts';
import { inboxChannelSummariesState } from '@/inbox/states/inboxChannelSummariesState';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  GetAgentChatChannelSummariesDocument,
} from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const useRefreshInboxChannelSummaries = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const isInboxViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_INBOX_VIEWS_ENABLED,
  );
  const { refreshInboxThreadViewCounts } = useRefreshInboxThreadViewCounts();

  const refreshInboxChannelSummaries = useCallback(async () => {
    if (isInboxViewsEnabled) {
      await refreshInboxThreadViewCounts();

      return;
    }

    const summaries = (
      await apolloClient
        .query({
          query: GetAgentChatChannelSummariesDocument,
          fetchPolicy: 'network-only',
        })
        .catch(() => undefined)
    )?.data?.agentChatChannelSummaries;

    if (!isDefined(summaries)) {
      return;
    }

    const summariesByChannelId = Object.fromEntries(
      summaries.map(({ channelId, ...summary }) => [channelId, summary]),
    );

    if (
      !isDeeplyEqual(
        store.get(inboxChannelSummariesState.atom),
        summariesByChannelId,
      )
    ) {
      store.set(inboxChannelSummariesState.atom, summariesByChannelId);
    }
  }, [apolloClient, isInboxViewsEnabled, refreshInboxThreadViewCounts, store]);

  return { refreshInboxChannelSummaries };
};
