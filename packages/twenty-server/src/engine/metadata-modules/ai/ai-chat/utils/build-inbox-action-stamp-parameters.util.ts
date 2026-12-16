import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { computeInboxThreadArchivedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-archived-at.util';

export const buildInboxActionStampParameters = ({
  action,
  snoozedUntil,
}: {
  action: InboxAction;
  snoozedUntil: Date | null;
}): (Date | null)[] => {
  const writtenAt = new Date();

  if (action === InboxAction.SNOOZE) {
    return [
      snoozedUntil,
      computeInboxThreadArchivedAt({ snoozedUntil, writtenAt }),
    ];
  }

  if (action === InboxAction.ARCHIVE || action === InboxAction.UNSUBSCRIBE) {
    return [writtenAt];
  }

  return [];
};
