import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconZzz } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { inboxSnoozeTargetComponentState } from '@/side-panel/states/inboxSnoozeTargetComponentState';
import { inboxThreadSelectionComponentState } from '@/side-panel/states/inboxThreadSelectionComponentState';
import { type AgentChatInboxActionTarget } from '~/generated-metadata/graphql';

type OpenSnoozeAiChatInSidePanelParams = {
  selection: InboxThreadSelection;
  target: AgentChatInboxActionTarget;
};

export const useOpenSnoozeAiChatInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openSnoozeAiChatInSidePanel = useCallback(
    ({ selection, target }: OpenSnoozeAiChatInSidePanelParams) => {
      const pageId = v4();

      store.set(
        inboxThreadSelectionComponentState.atomFamily({ instanceId: pageId }),
        selection,
      );
      store.set(
        inboxSnoozeTargetComponentState.atomFamily({ instanceId: pageId }),
        target,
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

  return { openSnoozeAiChatInSidePanel };
};
