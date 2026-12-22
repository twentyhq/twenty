import { type InboxActionTarget } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action-target.enum';
import { type InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';

export type InboxThreadBulkAction =
  | { type: 'assign'; assigneeWorkspaceMemberId: string | null }
  | {
      type: 'updateInboxState';
      action: InboxAction;
      target: InboxActionTarget;
      snoozedUntil: string | null;
    };
