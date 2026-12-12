import { resizablePanelWidthChangeSourcesState } from '@/ui/layout/resizable-panel/states/resizablePanelWidthChangeSourcesState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { type TransitionEvent, useCallback } from 'react';

// React only copies propertyName onto the synthetic event for transitionend
const isOwnWidthTransition = (event: TransitionEvent<HTMLElement>) =>
  event.target === event.currentTarget &&
  event.nativeEvent.propertyName === 'width';

export const useResizablePanelWidthChange = (source: string) => {
  const setResizablePanelWidthChangeSources = useSetAtomState(
    resizablePanelWidthChangeSourcesState,
  );

  const startWidthChange = useCallback(() => {
    setResizablePanelWidthChangeSources((sources) =>
      sources.includes(source) ? sources : [...sources, source],
    );
  }, [setResizablePanelWidthChangeSources, source]);

  const stopWidthChange = useCallback(() => {
    setResizablePanelWidthChangeSources((sources) =>
      sources.includes(source)
        ? sources.filter((activeSource) => activeSource !== source)
        : sources,
    );
  }, [setResizablePanelWidthChangeSources, source]);

  const handleWidthTransitionRun = (event: TransitionEvent<HTMLElement>) => {
    if (isOwnWidthTransition(event)) {
      startWidthChange();
    }
  };

  const handleWidthTransitionStop = (event: TransitionEvent<HTMLElement>) => {
    if (isOwnWidthTransition(event)) {
      stopWidthChange();
    }
  };

  return {
    startWidthChange,
    stopWidthChange,
    widthTransitionHandlers: {
      onTransitionRun: handleWidthTransitionRun,
      onTransitionEnd: handleWidthTransitionStop,
      onTransitionCancel: handleWidthTransitionStop,
    },
  };
};
