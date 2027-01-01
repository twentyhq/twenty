import { InboxThreadConversationType } from 'twenty-shared/ai';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { useRecentInboxThreads } from '@/inbox/hooks/useRecentInboxThreads';
import { getInboxDirectMessages } from '@/inbox/utils/getInboxDirectMessages';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useInboxDirectMessages = () => {
  const { threads, isLoading, endCursor, hasNextPage, fetchMoreThreads } =
    useRecentInboxThreads(InboxThreadConversationType.DIRECT_MESSAGE);
  const currentWorkspaceMemberId = useAtomStateValue(
    currentWorkspaceMemberState,
  )?.id;
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const onlineWorkspaceMemberIds = useAtomStateValue(
    onlineWorkspaceMemberIdsState,
  );
  const { directMessages, suggestedMembers } = getInboxDirectMessages({
    threads,
    currentWorkspaceMemberId,
    workspaceMembers: currentWorkspaceMembers,
    onlineWorkspaceMemberIds,
  });

  return {
    directMessages,
    suggestedMembers: isLoading ? [] : suggestedMembers,
    endCursor,
    hasNextPage,
    fetchMoreThreads,
  };
};
