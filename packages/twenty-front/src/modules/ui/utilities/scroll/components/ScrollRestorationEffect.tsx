import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { ScrollWrapperComponentInstanceContext } from '@/ui/utilities/scroll/states/contexts/ScrollWrapperComponentInstanceContext';
import { restoreScrollTopWhenScrollable } from '@/ui/utilities/scroll/utils/restoreScrollTopWhenScrollable';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';

type ScrollRestorationEffectProps = {
  scrollTop: number;
};

export const ScrollRestorationEffect = ({
  scrollTop,
}: ScrollRestorationEffectProps) => {
  const componentInstanceId = useAvailableComponentInstanceIdOrThrow(
    ScrollWrapperComponentInstanceContext,
  );

  useLayoutEffect(() => {
    const scrollWrapperElement = document.getElementById(
      `scroll-wrapper-${componentInstanceId}`,
    );

    if (!isDefined(scrollWrapperElement)) {
      return;
    }

    return restoreScrollTopWhenScrollable({ scrollWrapperElement, scrollTop });
  }, [componentInstanceId, scrollTop]);

  return null;
};
