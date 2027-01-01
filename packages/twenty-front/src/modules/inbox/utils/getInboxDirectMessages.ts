import { getInboxDirectMessagePeerWorkspaceMemberIds } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type InboxThreadListItemData } from '@/inbox/types/InboxThreadListItemData';
import { getInboxDirectMessageMember } from '@/inbox/utils/getInboxDirectMessageMember';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getInboxDirectMessages = ({
  threads,
  currentWorkspaceMemberId,
  workspaceMembers,
  onlineWorkspaceMemberIds,
}: {
  threads: InboxThreadListItemData[];
  currentWorkspaceMemberId: string | undefined;
  workspaceMembers: PartialWorkspaceMember[];
  onlineWorkspaceMemberIds: string[] | null;
}) => {
  const membersById = new Map(
    workspaceMembers.map((member) => [
      member.id,
      getInboxDirectMessageMember(member),
    ]),
  );
  const directMessages = threads.map((thread) => {
    const [peerId] = getInboxDirectMessagePeerWorkspaceMemberIds({
      thread,
      currentWorkspaceMemberId,
    });

    return {
      threadId: thread.id,
      peer: membersById.get(peerId) ?? null,
      isUnread: thread.isUnread,
    };
  });

  const peerIds = new Set(
    directMessages.map(({ peer }) => peer?.workspaceMemberId).filter(isDefined),
  );
  const onlineIds = new Set(onlineWorkspaceMemberIds);
  const suggestedMembers = [...membersById.values()]
    .filter(
      ({ workspaceMemberId }) =>
        workspaceMemberId !== currentWorkspaceMemberId &&
        !peerIds.has(workspaceMemberId),
    )
    .sort(
      (memberA, memberB) =>
        Number(onlineIds.has(memberB.workspaceMemberId)) -
          Number(onlineIds.has(memberA.workspaceMemberId)) ||
        memberA.name.localeCompare(memberB.name),
    );

  return { directMessages, suggestedMembers };
};
