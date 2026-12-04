import { isResizablePanelWidthChangingState } from '@/ui/layout/resizable-panel/states/isResizablePanelWidthChangingState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { type AnimationEvent, type TransitionEvent, useEffect } from 'react';

// React only copies propertyName onto the synthetic event for transitionend
const isOwnWidthTransition = (event: TransitionEvent<HTMLElement>) =>
  event.target === event.currentTarget &&
  event.nativeEvent.propertyName === 'width';

export const useResizablePanelWidthTransition = () => {
  const setIsResizablePanelWidthChanging = useSetAtomState(
    isResizablePanelWidthChangingState,
  );

  // Unmounting mid-transition never fires transitionend
  useEffect(
    () => () => setIsResizablePanelWidthChanging(false),
    [setIsResizablePanelWidthChanging],
  );

  const handleWidthTransitionRun = (event: TransitionEvent<HTMLElement>) => {
    if (isOwnWidthTransition(event)) {
      setIsResizablePanelWidthChanging(true);
    }
  };

  const handleWidthTransitionStop = (event: TransitionEvent<HTMLElement>) => {
    if (isOwnWidthTransition(event)) {
      setIsResizablePanelWidthChanging(false);
    }
  };

  const handleWidthAnimationStart = (event: AnimationEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      setIsResizablePanelWidthChanging(true);
    }
  };

  const handleWidthAnimationEnd = (event: AnimationEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      setIsResizablePanelWidthChanging(false);
    }
  };

  return {
    onAnimationStart: handleWidthAnimationStart,
    onAnimationEnd: handleWidthAnimationEnd,
    onTransitionRun: handleWidthTransitionRun,
    onTransitionEnd: handleWidthTransitionStop,
    onTransitionCancel: handleWidthTransitionStop,
  };
};
