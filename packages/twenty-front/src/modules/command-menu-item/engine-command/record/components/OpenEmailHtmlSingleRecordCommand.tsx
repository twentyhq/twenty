import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useOpenEmailHtmlInSidePanel } from '@/side-panel/hooks/useOpenEmailHtmlInSidePanel';

export const OpenEmailHtmlSingleRecordCommand = () => {
  const { openEmailHtmlInSidePanel } = useOpenEmailHtmlInSidePanel();

  return (
    <HeadlessEngineCommandWrapperEffect
      execute={openEmailHtmlInSidePanel}
      ready
    />
  );
};
