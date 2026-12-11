import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useOpenEmailPreviewInSidePanel } from '@/side-panel/hooks/useOpenEmailPreviewInSidePanel';

export const OpenEmailPreviewSingleRecordCommand = () => {
  const { openEmailPreviewInSidePanel } = useOpenEmailPreviewInSidePanel();

  return (
    <HeadlessEngineCommandWrapperEffect
      execute={openEmailPreviewInSidePanel}
      ready
    />
  );
};
