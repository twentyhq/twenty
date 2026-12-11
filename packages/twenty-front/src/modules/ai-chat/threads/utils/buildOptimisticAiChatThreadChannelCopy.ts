import { type AiChatThreadChannelCopyChange } from '@/ai-chat/threads/types/AiChatThreadChannelCopyChange';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const buildOptimisticAiChatThreadChannelCopy = (
  change: AiChatThreadChannelCopyChange,
): Pick<AiChatThreadRecord, 'channelArchivedAt' | 'channelSnoozedUntil'> => {
  switch (change.action) {
    case AgentChatInboxAction.ARCHIVE:
      return {
        channelArchivedAt: new Date().toISOString(),
        channelSnoozedUntil: null,
      };
    case AgentChatInboxAction.SNOOZE:
      return {
        channelArchivedAt: new Date().toISOString(),
        channelSnoozedUntil: change.snoozedUntil.toISOString(),
      };
    case AgentChatInboxAction.MOVE_TO_INBOX:
      return { channelArchivedAt: null, channelSnoozedUntil: null };
  }
};
