import { type InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';

export type InboxThreadTriageChange =
  | { action: InboxAction.ARCHIVE }
  | { action: InboxAction.SNOOZE; snoozedUntil: Date }
  | { action: InboxAction.MOVE_TO_INBOX };
