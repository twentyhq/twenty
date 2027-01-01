import { useStore } from 'jotai';
import { useEffect } from 'react';

import { SCROLL_RESTORATION_TOP_THRESHOLD_PX } from '@/ui/utilities/scroll/constants/ScrollRestorationTopThreshold';
import { scrollWrapperScrollTopComponentState } from '@/ui/utilities/scroll/states/scrollWrapperScrollTopComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

type SaveSettingsPageScrollPositionEffectProps = {
  storageKey: string;
};

export const SaveSettingsPageScrollPositionEffect = ({
  storageKey,
}: SaveSettingsPageScrollPositionEffectProps) => {
  const store = useStore();
  const scrollTopAtom = useAtomComponentStateCallbackState(
    scrollWrapperScrollTopComponentState,
  );

  useEffect(() => {
    return store.sub(scrollTopAtom, () => {
      const scrollTop = store.get(scrollTopAtom);

      if (scrollTop <= SCROLL_RESTORATION_TOP_THRESHOLD_PX) {
        sessionStorage.removeItem(storageKey);
        return;
      }

      sessionStorage.setItem(storageKey, scrollTop.toString());
    });
  }, [scrollTopAtom, storageKey, store]);

  return null;
};
