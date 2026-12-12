import { useResizablePanelWidthChange } from '@/ui/layout/resizable-panel/hooks/useResizablePanelWidthChange';
import { useEffect } from 'react';

type ResizablePanelWidthChangeEffectProps = {
  source: string;
  isChanging?: boolean;
};

// Releases the source on unmount or cancellation, where no end event fires
export const ResizablePanelWidthChangeEffect = ({
  source,
  isChanging = false,
}: ResizablePanelWidthChangeEffectProps) => {
  const { startWidthChange, stopWidthChange } =
    useResizablePanelWidthChange(source);

  useEffect(() => {
    if (isChanging) {
      startWidthChange();
    }

    return stopWidthChange;
  }, [isChanging, startWidthChange, stopWidthChange]);

  return null;
};
