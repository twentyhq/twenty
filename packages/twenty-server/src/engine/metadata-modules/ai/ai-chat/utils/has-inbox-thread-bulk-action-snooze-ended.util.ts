import { isDefined } from 'twenty-shared/utils';

import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { type InboxThreadBulkAction } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-bulk-action.type';

export const hasInboxThreadBulkActionSnoozeEnded = (
  action: InboxThreadBulkAction,
): boolean =>
  action.type === 'updateInboxState' &&
  action.action === InboxAction.SNOOZE &&
  isDefined(action.snoozedUntil) &&
  new Date(action.snoozedUntil).getTime() <= Date.now();
