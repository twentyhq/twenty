import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconZzz } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';
import { snoozeAiChatThreadIdsComponentState } from '@/side-panel/states/snoozeAiChatThreadIdsComponentState';

export const useOpenSnoozeAiChatInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openSnoozePage = useCallback(
    ({ pageId, isInChannel }: { pageId: string; isInChannel: boolean }) => {
      store.set(
        isSnoozeInboxForChannelComponentState.atomFamily({
          instanceId: pageId,
        }),
        isInChannel,
      );

      navigateSidePanelMenu({
        page: SidePanelPages.SnoozeAiChat,
        pageTitle: t`Snooze`,
        pageIcon: IconZzz,
        pageId,
      });
    },
    [navigateSidePanelMenu, store, t],
  );

  const openSnoozeAiChatInSidePanel = useCallback(
    ({
      threadIds,
      isInChannel,
    }: {
      threadIds: string[];
      isInChannel: boolean;
    }) => {
      const pageId = v4();

      store.set(
        snoozeAiChatThreadIdsComponentState.atomFamily({ instanceId: pageId }),
        threadIds,
      );

      openSnoozePage({ pageId, isInChannel });
    },
    [openSnoozePage, store],
  );

  const openSnoozeInboxThreadsTargetedInContextStoreInSidePanel = useCallback(
    ({
      contextStoreInstanceId,
      isInChannel,
    }: {
      contextStoreInstanceId: string;
      isInChannel: boolean;
    }) => {
      openSnoozePage({ pageId: contextStoreInstanceId, isInChannel });
    },
    [openSnoozePage],
  );

  return {
    openSnoozeAiChatInSidePanel,
    openSnoozeInboxThreadsTargetedInContextStoreInSidePanel,
  };
};
