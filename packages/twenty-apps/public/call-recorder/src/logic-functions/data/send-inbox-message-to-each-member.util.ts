import { sendInboxMessage } from 'twenty-sdk/logic-function';

import { type InboxMessage } from 'src/logic-functions/types/inbox-message.type';
import { isNotFoundError } from 'src/logic-functions/utils/is-not-found-error.util';

type SendInboxMessageToEachMemberResult = {
  threadIdByWorkspaceMemberId: Map<string, string>;
  skippedWorkspaceMemberIds: string[];
  failedSends: { workspaceMemberId: string; error: unknown }[];
};

// Stopping at a member's first failure keeps a retry from posting their messages out of order.
export const sendInboxMessageToEachMember = async ({
  workspaceMemberIds,
  buildMessages,
}: {
  workspaceMemberIds: string[];
  buildMessages: (workspaceMemberId: string) => InboxMessage[];
}): Promise<SendInboxMessageToEachMemberResult> => {
  const threadIdByWorkspaceMemberId = new Map<string, string>();
  const skippedWorkspaceMemberIds: string[] = [];
  const failedSends: SendInboxMessageToEachMemberResult['failedSends'] = [];

  for (const workspaceMemberId of workspaceMemberIds) {
    for (const message of buildMessages(workspaceMemberId)) {
      try {
        const { threadId } = await sendInboxMessage({
          ...message,
          workspaceMemberIds: [workspaceMemberId],
        });

        threadIdByWorkspaceMemberId.set(workspaceMemberId, threadId);
      } catch (error) {
        if (isNotFoundError(error)) {
          skippedWorkspaceMemberIds.push(workspaceMemberId);
        } else {
          failedSends.push({ workspaceMemberId, error });
        }

        break;
      }
    }
  }

  return {
    threadIdByWorkspaceMemberId,
    skippedWorkspaceMemberIds,
    failedSends,
  };
};
