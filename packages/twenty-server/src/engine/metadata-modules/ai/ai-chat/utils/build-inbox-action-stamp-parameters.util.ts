import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { computeInboxThreadArchivedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-archived-at.util';

export const buildInboxActionStampParameters = ({
  action,
  snoozedUntil,
}: {
  action: AgentChatInboxAction;
  snoozedUntil: Date | null;
}): (Date | null)[] => {
  const writtenAt = new Date();

  if (action === AgentChatInboxAction.SNOOZE) {
    return [
      snoozedUntil,
      computeInboxThreadArchivedAt({ snoozedUntil, writtenAt }),
    ];
  }

  if (
    action === AgentChatInboxAction.ARCHIVE ||
    action === AgentChatInboxAction.UNSUBSCRIBE
  ) {
    return [writtenAt];
  }

  return [];
};
