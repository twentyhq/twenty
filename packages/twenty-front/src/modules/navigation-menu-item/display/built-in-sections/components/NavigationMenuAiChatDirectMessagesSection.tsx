import { type ReactNode } from 'react';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { InboxOpenDirectMessageButton } from '@/inbox/components/InboxOpenDirectMessageButton';
import { NavigationDrawerInboxDirectMessagesSection } from '@/inbox/components/NavigationDrawerInboxDirectMessagesSection';
import { inboxDirectMessageSidebarItemsSelector } from '@/inbox/states/selectors/inboxDirectMessageSidebarItemsSelector';
import { OnlineWorkspaceMemberIdsEffect } from '@/tab-presence/components/OnlineWorkspaceMemberIdsEffect';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type NavigationMenuAiChatDirectMessagesSectionProps = {
  visibleItemLimit?: number | null;
  headerAction?: ReactNode;
};

export const NavigationMenuAiChatDirectMessagesSection = ({
  visibleItemLimit,
  headerAction,
}: NavigationMenuAiChatDirectMessagesSectionProps) => {
  const currentThreadId = useAiChatPageThreadId();
  const { handleThreadClick } = useAiChatThreadClick({
    resetNavigationStack: true,
  });
  const inboxDirectMessageSidebarItems = useAtomStateValue(
    inboxDirectMessageSidebarItemsSelector,
  );

  return (
    <>
      <OnlineWorkspaceMemberIdsEffect />
      <NavigationDrawerInboxDirectMessagesSection
        directMessages={inboxDirectMessageSidebarItems}
        currentThreadId={currentThreadId}
        onSelect={(threadId) => handleThreadClick({ id: threadId })}
        memberPicker={
          headerAction ?? (
            <InboxOpenDirectMessageButton shouldOpenInFullPage={false} />
          )
        }
        visibleItemLimit={visibleItemLimit ?? null}
      />
    </>
  );
};
