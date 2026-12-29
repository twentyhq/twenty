import { OpenRecordIn, StandardObjectNameSingular } from 'twenty-shared/types';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { useOpenInboxThreadInSplitView } from '@/inbox/hooks/useOpenInboxThreadInSplitView';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { isAiModePath } from '~/utils/isAiModePath';

export const useSwitchToNewInboxThread = () => {
  const openRecordIn = useResolveOpenRecordIn(
    StandardObjectNameSingular.InboxThread,
  );
  const { openNewInboxThreadInSplitView } = useOpenInboxThreadInSplitView();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const openNewInboxThreadInPreferredSplitView = () =>
    openRecordIn === OpenRecordIn.SPLIT_VIEW && openNewInboxThreadInSplitView();
  const { switchToNewAiChat } = useSwitchToNewAiChat({
    shouldOpenInFullPage: openRecordIn !== OpenRecordIn.SIDE_PANEL,
    shouldKeepInboxChannelInSidePanel: true,
    openNewAiChatInSplitView: openNewInboxThreadInPreferredSplitView,
  });

  const switchToNewInboxThread = (
    newInboxThread: Parameters<typeof switchToNewAiChat>[0] = {},
  ) => {
    const isShownInSidePanel =
      openRecordIn === OpenRecordIn.SIDE_PANEL &&
      !isAiModePath(window.location.pathname);
    const newInboxThreadId = switchToNewAiChat(newInboxThread);

    if (!isShownInSidePanel) {
      void closeSidePanelMenu();
    }

    return newInboxThreadId;
  };

  return { switchToNewInboxThread };
};
