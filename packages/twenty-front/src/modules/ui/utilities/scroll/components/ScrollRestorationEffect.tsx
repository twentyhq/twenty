import { useStore } from 'jotai';
import { useEffect, useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { SCROLL_RESTORATION_TOP_THRESHOLD_PX } from '@/ui/utilities/scroll/constants/ScrollRestorationTopThreshold';
import { ScrollWrapperComponentInstanceContext } from '@/ui/utilities/scroll/states/contexts/ScrollWrapperComponentInstanceContext';
import { scrollWrapperScrollTopComponentState } from '@/ui/utilities/scroll/states/scrollWrapperScrollTopComponentState';
import { restoreScrollTopWhenScrollable } from '@/ui/utilities/scroll/utils/restoreScrollTopWhenScrollable';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

type ScrollRestorationEffectProps = {
  pathname: string;
};

export const ScrollRestorationEffect = ({
  pathname,
}: ScrollRestorationEffectProps) => {
  const store = useStore();
  const componentInstanceId = useAvailableComponentInstanceIdOrThrow(
    ScrollWrapperComponentInstanceContext,
  );
  const scrollTopAtom = useAtomComponentStateCallbackState(
    scrollWrapperScrollTopComponentState,
  );
  const storageKey = `scroll-${pathname}-${componentInstanceId}`;

  useLayoutEffect(() => {
    const scrollWrapperElement = document.getElementById(
      `scroll-wrapper-${componentInstanceId}`,
    );

    if (!isDefined(scrollWrapperElement)) {
      return;
    }

    const storedScrollTop = sessionStorage.getItem(storageKey);

    if (!isDefined(storedScrollTop)) {
      return;
    }

    const savedScrollTop = Number(storedScrollTop);

    if (!Number.isFinite(savedScrollTop) || savedScrollTop <= 0) {
      return;
    }

    return restoreScrollTopWhenScrollable({
      scrollWrapperElement,
      scrollTop: savedScrollTop,
    });
  }, [componentInstanceId, storageKey]);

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
