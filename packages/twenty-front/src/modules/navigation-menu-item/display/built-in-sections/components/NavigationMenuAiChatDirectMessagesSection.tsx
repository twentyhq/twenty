import { type ReactNode } from 'react';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { InboxOpenDirectMessageButton } from '@/inbox/components/InboxOpenDirectMessageButton';
import { InboxThreadListFetchMoreTrigger } from '@/inbox/components/InboxThreadListFetchMoreTrigger';
import { NavigationDrawerInboxDirectMessagesSection } from '@/inbox/components/NavigationDrawerInboxDirectMessagesSection';
import { INBOX_RECENT_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxRecentThreadListSource';
import { useInboxThreadList } from '@/inbox/hooks/useInboxThreadList';
import { inboxDirectMessageSidebarItemsSelector } from '@/inbox/states/selectors/inboxDirectMessageSidebarItemsSelector';
import { useSidePanelAiChatThreadId } from '@/side-panel/hooks/useSidePanelAiChatThreadId';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type NavigationMenuAiChatDirectMessagesSectionProps = {
  visibleItemLimit?: number | null;
  headerAction?: ReactNode;
};

export const NavigationMenuAiChatDirectMessagesSection = ({
  visibleItemLimit,
  headerAction,
}: NavigationMenuAiChatDirectMessagesSectionProps) => {
  const sidePanelThreadId = useSidePanelAiChatThreadId();
  const pageThreadId = useAiChatPageThreadId();
  const { handleThreadClick } = useAiChatThreadClick({
    resetNavigationStack: true,
  });
  const { inboxThreadList } = useInboxThreadList(
    INBOX_RECENT_THREAD_LIST_SOURCE,
  );
  const inboxDirectMessageSidebarItems = useAtomStateValue(
    inboxDirectMessageSidebarItemsSelector,
  );

  return (
    <NavigationDrawerInboxDirectMessagesSection
      directMessages={inboxDirectMessageSidebarItems}
      currentThreadId={sidePanelThreadId ?? pageThreadId}
      onSelect={(threadId) => handleThreadClick({ id: threadId })}
      memberPicker={
        headerAction ?? (
          <InboxOpenDirectMessageButton shouldOpenInFullPage={false} />
        )
      }
      visibleItemLimit={visibleItemLimit ?? null}
      hasMoreItemsToLoad={inboxThreadList?.hasNextPage ?? false}
      fetchMoreTrigger={
        <InboxThreadListFetchMoreTrigger
          key={inboxThreadList?.endCursor ?? ''}
          source={INBOX_RECENT_THREAD_LIST_SOURCE}
        />
      }
    />
  );
};
