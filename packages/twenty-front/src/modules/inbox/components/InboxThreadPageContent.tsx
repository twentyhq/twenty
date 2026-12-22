import { type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { AiChatThreadPageContent } from '@/ai-chat/instance/components/AiChatThreadPageContent';
import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { InboxDirectMessageTitle } from '@/inbox/components/InboxDirectMessageTitle';
import { InboxNewThreadListToggle } from '@/inbox/components/InboxNewThreadListToggle';
import { useIsInboxSplitView } from '@/inbox/hooks/useIsInboxSplitView';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { isInboxPath } from '~/utils/isInboxPath';

type InboxThreadPageContentProps = {
  threadId: string;
  headerActions?: ReactNode;
  headerTitlePrefix?: ReactNode;
};

export const InboxThreadPageContent = ({
  threadId,
  headerActions,
  headerTitlePrefix,
}: InboxThreadPageContentProps) => {
  const { pathname } = useLocation();
  const isSplitView = useIsInboxSplitView();
  const isDirectMessage = useAtomFamilySelectorValue(
    aiChatThreadIsDirectMessageFamilySelector,
    threadId,
  );

  if (threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    const isInboxPage = isInboxPath(pathname);

    return (
      <AiChatNewThreadPageContent
        isRecordPage={!isInboxPage}
        headerIcon={isInboxPage && <InboxNewThreadListToggle />}
        headerActions={headerActions}
        showInformationBanner={!isInboxPage || !isSplitView}
      />
    );
  }

  return (
    <AiChatThreadPageContent
      threadId={threadId}
      headerActions={headerActions}
      headerTitle={
        isDirectMessage ? (
          <InboxDirectMessageTitle threadId={threadId} />
        ) : undefined
      }
      headerTitlePrefix={headerTitlePrefix}
    />
  );
};
