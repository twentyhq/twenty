import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { SCROLL_RESTORATION_TOP_THRESHOLD_PX } from '@/ui/utilities/scroll/constants/ScrollRestorationTopThreshold';
import { useScrollWrapperHTMLElement } from '@/ui/utilities/scroll/hooks/useScrollWrapperHTMLElement';
import { ScrollWrapperComponentInstanceContext } from '@/ui/utilities/scroll/states/contexts/ScrollWrapperComponentInstanceContext';
import { scrollWrapperScrollLeftComponentState } from '@/ui/utilities/scroll/states/scrollWrapperScrollLeftComponentState';
import { scrollWrapperScrollTopComponentState } from '@/ui/utilities/scroll/states/scrollWrapperScrollTopComponentState';
import { restoreScrollTopWhenScrollable } from '@/ui/utilities/scroll/utils/restoreScrollTopWhenScrollable';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useScrollRestoration = (sessionStoragePathname?: string) => {
  const store = useStore();
  const componentInstanceId = useAvailableComponentInstanceIdOrThrow(
    ScrollWrapperComponentInstanceContext,
  );
  const { getScrollWrapperElement } = useScrollWrapperHTMLElement();
  const scrollTopAtom = useAtomComponentStateCallbackState(
    scrollWrapperScrollTopComponentState,
  );
  const scrollLeftAtom = useAtomComponentStateCallbackState(
    scrollWrapperScrollLeftComponentState,
  );
  const storageKey = isDefined(sessionStoragePathname)
    ? `scroll-${sessionStoragePathname}-${componentInstanceId}`
    : undefined;

  const restoreScrollPosition = useCallback(() => {
    const { scrollWrapperElement } = getScrollWrapperElement();

    if (!isDefined(scrollWrapperElement)) {
      return;
    }

    if (!isDefined(storageKey)) {
      scrollWrapperElement.scrollTo({
        top: store.get(scrollTopAtom),
        left: store.get(scrollLeftAtom),
      });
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
  }, [
    getScrollWrapperElement,
    scrollLeftAtom,
    scrollTopAtom,
    storageKey,
    store,
  ]);

  const subscribeToScrollPosition = useCallback(() => {
    if (!isDefined(storageKey)) {
      return;
    }

    return store.sub(scrollTopAtom, () => {
      const scrollTop = store.get(scrollTopAtom);

      if (scrollTop <= SCROLL_RESTORATION_TOP_THRESHOLD_PX) {
        sessionStorage.removeItem(storageKey);
        return;
      }

      sessionStorage.setItem(storageKey, scrollTop.toString());
    });
  }, [scrollTopAtom, storageKey, store]);

  return { restoreScrollPosition, subscribeToScrollPosition };
};
