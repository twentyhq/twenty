import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useOpenAskAiPageInSidePanel } from '@/side-panel/hooks/useOpenAskAiPageInSidePanel';

export const AskAiCommand = () => {
  const { openAskAiPage } = useOpenAskAiPageInSidePanel();

  const onExecute = () => {
    openAskAiPage({ resetNavigationStack: false });
  };

  return <HeadlessEngineCommandWrapperEffect execute={onExecute} />;
};
