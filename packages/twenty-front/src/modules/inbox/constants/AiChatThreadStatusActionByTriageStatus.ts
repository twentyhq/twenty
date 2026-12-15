import { type AiChatThreadTriageStatus } from '@/inbox/types/AiChatThreadTriageStatus';
import { InboxAction } from '@/ai-chat/threads/types/InboxAction';

export const AI_CHAT_THREAD_STATUS_ACTION_BY_TRIAGE_STATUS: Record<
  AiChatThreadTriageStatus,
  InboxAction
> = {
  open: InboxAction.MOVE_TO_INBOX,
  snoozed: InboxAction.SNOOZE,
  done: InboxAction.ARCHIVE,
};
