import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useGetScrollWrapperElement } from '@/ui/utilities/scroll/hooks/useGetScrollWrapperElement';
import { restoreScrollTopWhenScrollable } from '@/ui/utilities/scroll/utils/restoreScrollTopWhenScrollable';

type ScrollRestorationEffectProps = {
  scrollTop: number;
};

export const ScrollRestorationEffect = ({
  scrollTop,
}: ScrollRestorationEffectProps) => {
  const { getScrollWrapperElement } = useGetScrollWrapperElement();

  useLayoutEffect(() => {
    const { scrollWrapperElement } = getScrollWrapperElement();

    if (!isDefined(scrollWrapperElement)) {
      return;
    }

    return restoreScrollTopWhenScrollable({ scrollWrapperElement, scrollTop });
  }, [getScrollWrapperElement, scrollTop]);

  return null;
};
