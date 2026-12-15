import { type InboxAction } from '@/ai-chat/threads/types/InboxAction';

export type AiChatThreadChannelCopyChange =
  | {
      action: InboxAction.ARCHIVE | InboxAction.MOVE_TO_INBOX;
    }
  | { action: InboxAction.SNOOZE; snoozedUntil: Date };
