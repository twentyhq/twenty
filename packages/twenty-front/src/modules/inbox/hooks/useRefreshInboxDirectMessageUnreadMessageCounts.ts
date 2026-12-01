import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { buildInboxDirectMessageUnreadMessageCountsByThreadId } from '@/inbox/utils/buildInboxDirectMessageUnreadMessageCountsByThreadId';
import { inboxDirectMessageUnreadMessageCountsState } from '@/inbox/states/inboxDirectMessageUnreadMessageCountsState';
import { GetAgentChatDirectMessageUnreadCountsDocument } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';
import { logError } from '~/utils/logError';

export const useRefreshInboxDirectMessageUnreadMessageCounts = () => {
  const apolloClient = useApolloClient();
  const store = useStore();

  const refreshInboxDirectMessageUnreadMessageCounts = async () => {
    const unreadCounts = (
      await apolloClient
        .query({
          query: GetAgentChatDirectMessageUnreadCountsDocument,
          fetchPolicy: 'network-only',
          context: { queryDeduplication: false },
        })
        .catch((error) => {
          logError(error);

          return undefined;
        })
    )?.data?.agentChatDirectMessageUnreadCounts;

    if (!isDefined(unreadCounts)) {
      return;
    }

    const unreadMessageCountsByThreadId =
      buildInboxDirectMessageUnreadMessageCountsByThreadId(unreadCounts);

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
  };

  return { refreshInboxDirectMessageUnreadMessageCounts };
};
