import { InboxThreadConversationType } from '@/ai/types/InboxThreadConversationType';
import { getInboxDirectMessagePeerWorkspaceMemberIds } from '@/ai/utils/get-inbox-direct-message-peer-workspace-member-ids.util';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { isNonEmptyString } from '@/utils/typeguard/isNonEmptyString';
import { isDefined } from '@/utils/validation/isDefined';
import { getWorkspaceMemberNameOrEmail } from '@/workspace/utils/getWorkspaceMemberNameOrEmail';

export const getInboxThreadDisplayLabel = ({
  thread,
  currentWorkspaceMemberId,
  workspaceMembers,
  fallbackLabel,
  formerMemberLabel,
}: {
  thread:
    | {
        title: string | null;
        conversationType?: InboxThreadConversationType;
        directMessageFirstWorkspaceMemberId?: string | null;
        directMessageSecondWorkspaceMemberId?: string | null;
      }
    | null
    | undefined;
  currentWorkspaceMemberId: string | undefined;
  workspaceMembers: readonly {
    id: string;
    name: { firstName: string; lastName: string };
    userEmail: string | null;
  }[];
  fallbackLabel: string;
  formerMemberLabel: string;
}): string => {
  if (thread?.conversationType !== InboxThreadConversationType.DIRECT_MESSAGE) {
    const title = thread?.title;

    return isNonEmptyString(title) ? title : fallbackLabel;
  }

  const peerWorkspaceMemberIds = getInboxDirectMessagePeerWorkspaceMemberIds({
    thread,
    currentWorkspaceMemberId,
  });

  if (!isNonEmptyArray(peerWorkspaceMemberIds)) {
    return formerMemberLabel;
  }

  return peerWorkspaceMemberIds
    .map((workspaceMemberId) => {
      const workspaceMember = workspaceMembers.find(
        ({ id }) => id === workspaceMemberId,
      );

      return isDefined(workspaceMember)
        ? (getWorkspaceMemberNameOrEmail(workspaceMember) ?? formerMemberLabel)
        : formerMemberLabel;
    })
    .join(', ');
};
