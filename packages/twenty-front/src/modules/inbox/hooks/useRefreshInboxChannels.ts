import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useRefreshInboxChannelSummaries } from '@/inbox/hooks/useRefreshInboxChannelSummaries';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { GetAgentChatChannelsDocument } from '~/generated-metadata/graphql';

export const useRefreshInboxChannels = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const { refreshInboxChannelSummaries } = useRefreshInboxChannelSummaries();

  const refreshInboxChannels = useCallback(async () => {
    const [channelsResult] = await Promise.all([
      apolloClient
        .query({
          query: GetAgentChatChannelsDocument,
          fetchPolicy: 'network-only',
        })
        .catch(() => undefined),
      refreshInboxChannelSummaries(),
    ]);

    const channels = channelsResult?.data?.agentChatChannels;

    if (!isDefined(channels)) {
      return;
    }

    store.set(aiChatChannelsState.atom, channels);
  }, [apolloClient, refreshInboxChannelSummaries, store]);

  return { refreshInboxChannels };
};
