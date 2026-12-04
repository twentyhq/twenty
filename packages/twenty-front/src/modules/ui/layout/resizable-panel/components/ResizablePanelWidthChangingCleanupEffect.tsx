import { isResizablePanelWidthChangingState } from '@/ui/layout/resizable-panel/states/isResizablePanelWidthChangingState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useEffect } from 'react';

// Unmounting mid-transition never fires transitionend
export const ResizablePanelWidthChangingCleanupEffect = () => {
  const setIsResizablePanelWidthChanging = useSetAtomState(
    isResizablePanelWidthChangingState,
  );

  useEffect(
    () => () => setIsResizablePanelWidthChanging(false),
    [setIsResizablePanelWidthChanging],
  );

  return null;
};
