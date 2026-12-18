import { isDefined } from 'twenty-shared/utils';

import { InboxThreadListGroup } from '@/inbox/components/InboxThreadListGroup';
import { InboxThreadListItem } from '@/inbox/components/InboxThreadListItem';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { groupInboxThreadsByDate } from '@/inbox/utils/groupInboxThreadsByDate';
import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';

type InboxThreadListProps = {
  threads: AiChatThreadRecord[];
  selectedThreadIds?: string[];
  onThreadClick: (thread: AiChatThreadRecord) => void;
  onDetachThread?: (threadId: string) => void;
};

export const InboxThreadList = ({
  threads,
  selectedThreadIds = [],
  onThreadClick,
  onDetachThread,
}: InboxThreadListProps) => {
  const { calendarStartDay } = useDateTimeFormat();
  const selectedThreadIdSet = new Set(selectedThreadIds);

  const renderThread = (thread: AiChatThreadRecord) => (
    <InboxThreadListItem
      key={thread.id}
      thread={thread}
      isSelected={selectedThreadIdSet.has(thread.id)}
      onClick={onThreadClick}
      onDetach={
        isDefined(onDetachThread) ? () => onDetachThread(thread.id) : undefined
      }
    />
  );

  return (
    <>
      {groupInboxThreadsByDate({
        threads,
        variant: 'compact',
        calendarStartDay,
      }).map((dateGroup) => (
        <InboxThreadListGroup
          key={dateGroup.id}
          title={dateGroup.title}
          variant="compact"
        >
          {dateGroup.threads.map(renderThread)}
        </InboxThreadListGroup>
      ))}
    </>
  );
};
