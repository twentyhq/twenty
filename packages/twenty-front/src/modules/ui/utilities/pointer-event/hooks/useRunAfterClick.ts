import { useStore } from 'jotai';
import { useEffect } from 'react';

import { isMousePressedState } from '@/ui/utilities/pointer-event/states/isMousePressedState';

export const useRunAfterClick = () => {
  const store = useStore();

  useEffect(() => {
    const handlePress = () => store.set(isMousePressedState.atom, true);
    const handleRelease = () => store.set(isMousePressedState.atom, false);

    window.addEventListener('mousedown', handlePress, true);
    window.addEventListener('mouseup', handleRelease, true);
    window.addEventListener('dragend', handleRelease, true);

    return () => {
      window.removeEventListener('mousedown', handlePress, true);
      window.removeEventListener('mouseup', handleRelease, true);
      window.removeEventListener('dragend', handleRelease, true);
    };
  }, [store]);

  const runAfterClick = (callback: () => void) => {
    if (!store.get(isMousePressedState.atom)) {
      setTimeout(callback);
      return;
    }

    const handleRelease = () => {
      window.removeEventListener('mouseup', handleRelease);
      window.removeEventListener('dragend', handleRelease);
      setTimeout(callback);
    };

    window.addEventListener('mouseup', handleRelease);
    window.addEventListener('dragend', handleRelease);
  };

  return { runAfterClick };
};
