import { useNavigate } from 'react-router-dom';
import { InboxThreadConversationType } from 'twenty-shared/ai';
import { OpenRecordIn, StandardObjectNameSingular } from 'twenty-shared/types';

import { useOpenAiChatThread } from '@/ai-chat/hooks/useOpenAiChatThread';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { useOpenInboxThreadInSplitView } from '@/inbox/hooks/useOpenInboxThreadInSplitView';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenInboxThread = () => {
  const objectNameSingular = StandardObjectNameSingular.InboxThread;
  const openRecordIn = useResolveOpenRecordIn(objectNameSingular);
  const { openAiChatThread } = useOpenAiChatThread();
  const { openInboxThreadInSplitView } = useOpenInboxThreadInSplitView();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const navigate = useNavigate();

  const openInboxThread = ({
    id: threadId,
    conversationType,
  }: Pick<AiChatThreadRecord, 'id' | 'conversationType'>) => {
    const recordPath = getRecordShowPagePath({
      objectNameSingular,
      recordId: threadId,
    });

    if (
      openRecordIn === OpenRecordIn.SPLIT_VIEW &&
      openInboxThreadInSplitView(recordPath)
    ) {
      return;
    }

    if (conversationType !== InboxThreadConversationType.DIRECT_MESSAGE) {
      openAiChatThread({ threadId, shouldOpenInFullPage: true });
      return;
    }

    void closeSidePanelMenu();
    navigate(recordPath, {
      surface: 'main',
      state: { isAiChatHandoffSkipped: true },
    });
  };

  return { openInboxThread };
};
