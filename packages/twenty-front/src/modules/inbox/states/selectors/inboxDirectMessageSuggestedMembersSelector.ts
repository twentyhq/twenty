import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesCollapsedMaxCount';
import { inboxDirectMessageSidebarItemsSelector } from '@/inbox/states/selectors/inboxDirectMessageSidebarItemsSelector';
import { inboxRecentThreadsLoadingSelector } from '@/inbox/states/selectors/inboxRecentThreadsLoadingSelector';
import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const inboxDirectMessageSuggestedMembersSelector = createAtomSelector<
  InboxDirectMessageMember[]
>({
  key: 'inboxDirectMessageSuggestedMembersSelector',
  get: ({ get }) => {
    const directMessages = get(inboxDirectMessageSidebarItemsSelector);
    const suggestionCount =
      INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT - directMessages.length;

    if (suggestionCount <= 0 || get(inboxRecentThreadsLoadingSelector)) {
      return [];
    }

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
      .map((workspaceMember) => ({
        workspaceMemberId: workspaceMember.id,
        name: getWorkspaceMemberNameOrEmail(workspaceMember),
        avatarUrl: workspaceMember.avatarUrl,
        email: workspaceMember.userEmail,
      }))
      .sort(
        (memberA, memberB) =>
          Number(onlineWorkspaceMemberIds.has(memberB.workspaceMemberId)) -
            Number(onlineWorkspaceMemberIds.has(memberA.workspaceMemberId)) ||
          memberA.name.localeCompare(memberB.name),
      )
      .slice(0, suggestionCount);
  },
  areEqual: isDeeplyEqual,
});
