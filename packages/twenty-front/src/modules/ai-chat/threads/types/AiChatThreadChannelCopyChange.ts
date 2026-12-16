import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

export type AiChatThreadChannelCopyChange =
  | {
      action: AgentChatInboxAction.ARCHIVE | AgentChatInboxAction.MOVE_TO_INBOX;
    }
  | { action: AgentChatInboxAction.SNOOZE; snoozedUntil: Date };
