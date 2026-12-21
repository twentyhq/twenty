import { type InboxThreadPresetFilter } from '@/ai/constants/inbox-thread-preset-filter.const';
import { InboxThreadConversationType } from '@/ai/types/InboxThreadConversationType';
import { type InboxThreadStatus } from '@/ai/types/InboxThreadStatus';
import { isDefined } from '@/utils/validation/isDefined';

// TODO(@bosiraphael): remove once the inbox list reads saved views; only the old inbox tabs use it (twentyhq/core-team-issues#3209)
export const isInboxThreadInPresetFilter = ({
  thread,
  inboxStatus,
  presetFilter,
}: {
  thread: {
    conversationType?: InboxThreadConversationType | null;
    pendingQuestionMessageId?: string | null;
    assigneeId?: string | null;
  };
  inboxStatus: Pick<
    InboxThreadStatus,
    'scope' | 'isMentioned' | 'isAssignedToMe'
  >;
  presetFilter: InboxThreadPresetFilter;
}): boolean => {
  if (thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE) {
    return false;
  }

  switch (presetFilter) {
    case 'active':
      return inboxStatus.scope === 'INBOX';
    case 'needsInput':
      return (
        inboxStatus.scope === 'INBOX' &&
        isDefined(thread.pendingQuestionMessageId)
      );
    case 'mentions':
      return inboxStatus.scope === 'INBOX' && inboxStatus.isMentioned;
    case 'assigned':
      return inboxStatus.scope === 'INBOX' && inboxStatus.isAssignedToMe;
    case 'assignedToAnyone':
      return inboxStatus.scope === 'INBOX' && isDefined(thread.assigneeId);
    case 'unassigned':
      return inboxStatus.scope === 'INBOX' && !isDefined(thread.assigneeId);
    case 'snoozed':
      return inboxStatus.scope === 'SNOOZED';
    case 'done':
      return inboxStatus.scope === 'ARCHIVED';
  }
};
