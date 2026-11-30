import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { inboxDirectMessageUnreadMessageCountsState } from '@/inbox/states/inboxDirectMessageUnreadMessageCountsState';
import { GetAgentChatDirectMessageUnreadCountsDocument } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';
import { logError } from '~/utils/logError';

export const useRefreshInboxDirectMessageUnreadMessageCounts = () => {
  const apolloClient = useApolloClient();
  const store = useStore();

  const refreshInboxDirectMessageUnreadMessageCounts = useCallback(async () => {
    const unreadCounts = (
      await apolloClient
        .query({
          query: GetAgentChatDirectMessageUnreadCountsDocument,
          fetchPolicy: 'network-only',
        })
        .catch((error) => {
          logError(error);

          return undefined;
        })
    )?.data?.agentChatDirectMessageUnreadCounts;

    if (!isDefined(unreadCounts)) {
      return;
    }

    const unreadMessageCountsByThreadId = Object.fromEntries(
      unreadCounts.map(({ threadId, unreadMessageCount }) => [
        threadId,
        unreadMessageCount,
      ]),
    );

    if (
      !isDeeplyEqual(
        store.get(inboxDirectMessageUnreadMessageCountsState.atom),
        unreadMessageCountsByThreadId,
      )
    ) {
      store.set(
        inboxDirectMessageUnreadMessageCountsState.atom,
        unreadMessageCountsByThreadId,
      );
    }
  }, [apolloClient, store]);

  return { refreshInboxDirectMessageUnreadMessageCounts };
};
