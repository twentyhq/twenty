import { isDefined } from 'twenty-shared/utils';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { inboxDirectMessageSidebarItemsSelector } from '@/inbox/states/selectors/inboxDirectMessageSidebarItemsSelector';
import { inboxRecentThreadsLoadingSelector } from '@/inbox/states/selectors/inboxRecentThreadsLoadingSelector';
import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { getInboxDirectMessageMember } from '@/inbox/utils/getInboxDirectMessageMember';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const inboxDirectMessageSuggestedMembersSelector = createAtomSelector<
  InboxDirectMessageMember[]
>({
  key: 'inboxDirectMessageSuggestedMembersSelector',
  get: ({ get }) => {
    if (get(inboxRecentThreadsLoadingSelector)) {
      return [];
    }

    const directMessages = get(inboxDirectMessageSidebarItemsSelector);

    const currentWorkspaceMemberId = get(currentWorkspaceMemberState)?.id;
    const onlineWorkspaceMemberIds = new Set(
      get(onlineWorkspaceMemberIdsState) ?? [],
    );
    const directMessagePeerIds = new Set(
      directMessages
        .map(({ peer }) => peer?.workspaceMemberId)
        .filter(isDefined),
    );

    return get(currentWorkspaceMembersState)
      .filter(
        ({ id }) =>
          id !== currentWorkspaceMemberId && !directMessagePeerIds.has(id),
      )
      .map(getInboxDirectMessageMember)
      .sort(
        (memberA, memberB) =>
          Number(onlineWorkspaceMemberIds.has(memberB.workspaceMemberId)) -
            Number(onlineWorkspaceMemberIds.has(memberA.workspaceMemberId)) ||
          memberA.name.localeCompare(memberB.name),
      );
  },
  areEqual: isDeeplyEqual,
});
