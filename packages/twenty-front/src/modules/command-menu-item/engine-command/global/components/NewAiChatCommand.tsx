import { useStore } from 'jotai';
import { useLocation } from 'react-router-dom';

import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useSwitchToNewAiChatInInboxChannel } from '@/inbox/hooks/useSwitchToNewAiChatInInboxChannel';
import { useSwitchToNewInboxThread } from '@/inbox/hooks/useSwitchToNewInboxThread';
import { useSwitchToNewInboxThreadInSplitView } from '@/inbox/hooks/useSwitchToNewInboxThreadInSplitView';
import { activeInboxViewSelector } from '@/inbox/states/selectors/activeInboxViewSelector';
import { isFocusedPageInInbox } from '@/inbox/utils/isFocusedPageInInbox';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { isAiChatPath } from '~/utils/isAiChatPath';

export const NewAiChatCommand = () => {
  const store = useStore();
  const { pathname } = useLocation();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { switchToNewInboxThread } = useSwitchToNewInboxThread();
  const { switchToNewInboxThreadInSplitView } =
    useSwitchToNewInboxThreadInSplitView();
  const { switchToNewAiChat } = useSwitchToNewAiChatInInboxChannel();

  const onExecute = () => {
    if (isInboxEnabled && isFocusedPageInInbox(store)) {
      switchToNewInboxThread({
        inboxChannelId:
          store.get(activeInboxViewSelector.atom)?.channelId ?? null,
      });
      return;
    }

    if (isInboxEnabled && !isAiChatPath(pathname)) {
      switchToNewInboxThreadInSplitView();
      return;
    }

    switchToNewAiChat();

    if (isAiChatPath(pathname)) {
      void closeSidePanelMenu();
    }
  };

  return <HeadlessEngineCommandWrapperEffect execute={onExecute} />;
};
