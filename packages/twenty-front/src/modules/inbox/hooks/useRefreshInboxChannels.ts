import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { GetAgentChatChannelsDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const useRefreshInboxChannels = () => {
  const apolloClient = useApolloClient();
  const store = useStore();

  const refreshInboxChannels = useCallback(async () => {
    const result = await apolloClient
      .query({
        query: GetAgentChatChannelsDocument,
        fetchPolicy: 'network-only',
      })
      .catch((error) => {
        logError(error);

        return undefined;
      });

    const channels = result?.data?.agentChatChannels;

    store.set(
      aiChatChannelsState.atom,
      (previousChannels) => channels ?? previousChannels ?? [],
    );
  }, [apolloClient, store]);

  return { refreshInboxChannels };
};
