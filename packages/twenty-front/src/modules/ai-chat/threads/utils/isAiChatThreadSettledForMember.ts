import { isDefined } from 'twenty-shared/utils';
import { getInboxThreadStatus } from 'twenty-shared/ai';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { type InboxThreadParticipantFieldsFragment } from '@/ai-chat/threads/types/InboxThreadParticipantFieldsFragment';

export const isAiChatThreadSettledForMember = ({
  thread,
  participant,
  workspaceMemberId,
}: {
  thread: Pick<
    AiChatThreadRecord,
    | 'deletedAt'
    | 'lastActivityAt'
    | 'lastMessageSenderWorkspaceMemberId'
    | 'workspaceMemberId'
    | 'assigneeId'
    | 'pendingQuestionMessageId'
  >;
  participant: InboxThreadParticipantFieldsFragment | undefined;
  workspaceMemberId: string;
}) => {
  const { scope, isUnread } = getInboxThreadStatus({
    lastActivityAt: thread.lastActivityAt,
    participant,
  });

  return (
    scope === 'INBOX' &&
    !isUnread &&
    !isDefined(thread.deletedAt) &&
    isDefined(thread.lastActivityAt) &&
    thread.workspaceMemberId === workspaceMemberId &&
    !isDefined(thread.lastMessageSenderWorkspaceMemberId) &&
    !isDefined(thread.pendingQuestionMessageId) &&
    thread.assigneeId !== workspaceMemberId
  );
};
