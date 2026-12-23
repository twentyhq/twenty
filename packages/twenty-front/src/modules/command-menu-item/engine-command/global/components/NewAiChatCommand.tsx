import { useStore } from 'jotai';
import { useLocation } from 'react-router-dom';

import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useSwitchToNewAiChatInInboxChannel } from '@/inbox/hooks/useSwitchToNewAiChatInInboxChannel';
import { useSwitchToNewInboxThread } from '@/inbox/hooks/useSwitchToNewInboxThread';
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
  const isOnLegacyAiChatPage = isAiChatPath(pathname);
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { switchToNewInboxThread } = useSwitchToNewInboxThread();
  const { switchToNewAiChat } = useSwitchToNewAiChatInInboxChannel({
    shouldOpenInFullPage: isOnLegacyAiChatPage,
  });

  const onExecute = () => {
    if (isInboxEnabled && isFocusedPageInInbox(store)) {
      switchToNewInboxThread({
        inboxChannelId:
          store.get(activeInboxViewSelector.atom)?.channelId ?? null,
      });
      return;
    }

    switchToNewAiChat();

    if (isOnLegacyAiChatPage) {
      void closeSidePanelMenu();
    }
  };

  return <HeadlessEngineCommandWrapperEffect execute={onExecute} />;
};
