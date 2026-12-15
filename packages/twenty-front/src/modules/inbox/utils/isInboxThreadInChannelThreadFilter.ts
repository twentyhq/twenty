import { isDefined } from 'twenty-shared/utils';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';

export const isInboxThreadInChannelThreadFilter = ({
  thread,
  filter,
  isMentioned,
}: {
  thread: Pick<AiChatThreadRecord, 'pendingQuestionMessageId'>;
  filter: InboxChannelThreadFilter;
  isMentioned: boolean;
}): boolean => {
  switch (filter) {
    case InboxChannelThreadFilter.ANY:
      return true;
    case InboxChannelThreadFilter.NEEDS_INPUT:
      return isDefined(thread.pendingQuestionMessageId);
    case InboxChannelThreadFilter.MENTIONED:
      return isMentioned;
  }
};
