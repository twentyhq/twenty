import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useGetScrollWrapperElement } from '@/ui/utilities/scroll/hooks/useGetScrollWrapperElement';
import { restoreScrollTopWhenScrollable } from '@/ui/utilities/scroll/utils/restoreScrollTopWhenScrollable';

type ScrollRestorationEffectProps = {
  scrollTop: number;
  scrollLeft?: number;
  shouldWaitForVerticalOverflow?: boolean;
};

export const ScrollRestorationEffect = ({
  scrollTop,
  scrollLeft,
  shouldWaitForVerticalOverflow = false,
}: ScrollRestorationEffectProps) => {
  const { getScrollWrapperElement } = useGetScrollWrapperElement();

  useLayoutEffect(() => {
    const { scrollWrapperElement } = getScrollWrapperElement();

    if (!isDefined(scrollWrapperElement)) {
      return;
    }

    if (isDefined(scrollLeft)) {
      scrollWrapperElement.scrollLeft = scrollLeft;
    }

    if (shouldWaitForVerticalOverflow && scrollTop > 0) {
      return restoreScrollTopWhenScrollable({
        scrollWrapperElement,
        scrollTop,
      });
    }

    scrollWrapperElement.scrollTop = scrollTop;
  }, [
    getScrollWrapperElement,
    scrollLeft,
    scrollTop,
    shouldWaitForVerticalOverflow,
  ]);

  return null;
};
