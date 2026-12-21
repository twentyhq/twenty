import { InboxThreadConversationType } from '@/ai/types/InboxThreadConversationType';
import { isDefined } from '@/utils/validation/isDefined';

type InboxThreadParticipationFields = {
  conversationType?: InboxThreadConversationType;
  isAssistantParticipant?: boolean;
  channelId?: string | null;
  workspaceMemberId?: string | null;
  writerWorkspaceMemberIds?: string[] | null;
};

export const isInboxThreadDirectAssistantChat = (
  thread: InboxThreadParticipationFields,
): boolean =>
  thread.conversationType === InboxThreadConversationType.STANDARD &&
  (thread.isAssistantParticipant ?? false) &&
  !isDefined(thread.channelId) &&
  (thread.writerWorkspaceMemberIds ?? []).every(
    (writerWorkspaceMemberId) =>
      writerWorkspaceMemberId === thread.workspaceMemberId,
  );
