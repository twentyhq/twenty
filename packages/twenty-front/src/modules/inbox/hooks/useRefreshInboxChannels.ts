import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useRefreshInboxChannelSummaries } from '@/inbox/hooks/useRefreshInboxChannelSummaries';
import { useRefreshShownInboxThreadList } from '@/inbox/hooks/useRefreshShownInboxThreadList';
import { INBOX_DEFAULT_SELECTED_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxDefaultSelectedThreadListSource';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { inboxSelectedThreadListSourceState } from '@/inbox/states/inboxSelectedThreadListSourceState';
import { isInboxSelectedThreadListSourceAccessible } from '@/inbox/utils/isInboxSelectedThreadListSourceAccessible';
import { GetAgentChatChannelsDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const useRefreshInboxChannels = () => {
  const apolloClient = useApolloClient();
  const store = useStore();
  const { refreshInboxChannelSummaries } = useRefreshInboxChannelSummaries();
  const { refreshShownInboxThreadList } = useRefreshShownInboxThreadList();

  const refreshInboxChannels = useCallback(async () => {
    const [channelsResult] = await Promise.all([
      apolloClient
        .query({
          query: GetAgentChatChannelsDocument,
          fetchPolicy: 'network-only',
        })
        .catch((error) => {
          logError(error);

          return undefined;
        }),
      refreshInboxChannelSummaries(),
    ]);

    const channels = channelsResult?.data?.agentChatChannels;

    store.set(
      aiChatChannelsState.atom,
      (previousChannels) => channels ?? previousChannels ?? [],
    );

    if (!isDefined(channels)) {
      return;
    }

    if (
      !isInboxSelectedThreadListSourceAccessible({
        source: store.get(inboxSelectedThreadListSourceState.atom),
        channels,
      })
    ) {
      store.set(
        inboxSelectedThreadListSourceState.atom,
        INBOX_DEFAULT_SELECTED_THREAD_LIST_SOURCE,
      );
      refreshShownInboxThreadList();
    }
  }, [
    apolloClient,
    refreshInboxChannelSummaries,
    refreshShownInboxThreadList,
    store,
  ]);

  return { refreshInboxChannels };
};
