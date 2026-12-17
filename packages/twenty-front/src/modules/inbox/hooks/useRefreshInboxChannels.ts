import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { GetAgentChatChannelsDocument } from '~/generated-metadata/graphql';

export const useRefreshInboxChannels = () => {
  const apolloClient = useApolloClient();
  const store = useStore();

  const refreshInboxChannels = useCallback(async () => {
    const { data } = await apolloClient.query({
      query: GetAgentChatChannelsDocument,
      fetchPolicy: 'network-only',
    });

    const channels = data?.agentChatChannels;

    if (isDefined(channels)) {
      store.set(aiChatChannelsState.atom, channels);
    }
  }, [apolloClient, store]);

  return { refreshInboxChannels };
};
