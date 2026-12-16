import { isDefined } from 'twenty-shared/utils';

import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { type InboxThreadTriageChange } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-triage-change.type';

export const buildInboxThreadTriageChange = ({
  action,
  snoozedUntil,
}: {
  action: InboxAction;
  snoozedUntil: Date | null;
}): InboxThreadTriageChange | null => {
  switch (action) {
    case InboxAction.ARCHIVE:
    case InboxAction.MOVE_TO_INBOX:
      return { action };
    case InboxAction.SNOOZE:
      return isDefined(snoozedUntil) ? { action, snoozedUntil } : null;
    default:
      return null;
  }
};
