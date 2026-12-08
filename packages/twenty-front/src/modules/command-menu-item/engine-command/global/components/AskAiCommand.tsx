import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconSparkles } from 'twenty-ui/icon';

import { addressAiChatNewThreadToAssistant } from '@/ai-chat/composer/utils/addressAiChatNewThreadToAssistant';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';

export const AskAiCommand = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanel } = useNavigateSidePanel();

  const onExecute = () => {
    addressAiChatNewThreadToAssistant({ store, shouldKeepChannel: true });

    navigateSidePanel({
      page: SidePanelPages.AskAI,
      pageTitle: t`Ask AI`,
      pageIcon: IconSparkles,
    });
  };

  return <HeadlessEngineCommandWrapperEffect execute={onExecute} />;
};
