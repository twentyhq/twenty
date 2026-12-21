import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { activeInboxViewSelector } from '@/inbox/states/selectors/activeInboxViewSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import { useSwitchToNewAiChatInInboxChannel } from '@/inbox/hooks/useSwitchToNewAiChatInInboxChannel';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { isAiModePath } from '~/utils/isAiModePath';

export const NewAiChatCommand = () => {
  const { pathname } = useLocation();
  const activeInboxView = useAtomStateValue(activeInboxViewSelector);
  const shouldOpenInFullPage =
    isAiModePath(pathname) || isDefined(activeInboxView);
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { switchToNewAiChat } = useSwitchToNewAiChatInInboxChannel({
    shouldOpenInFullPage,
  });

  const onExecute = () => {
    switchToNewAiChat();

    if (shouldOpenInFullPage) {
      void closeSidePanelMenu();
    }
  };

  return <HeadlessEngineCommandWrapperEffect execute={onExecute} />;
};
