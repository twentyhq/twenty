import { useCallback } from 'react';

import { ScrollWrapperComponentInstanceContext } from '@/ui/utilities/scroll/states/contexts/ScrollWrapperComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';

export const useGetScrollWrapperElement = (
  targetComponentInstanceId?: string,
) => {
  const instanceId = useAvailableComponentInstanceIdOrThrow(
    ScrollWrapperComponentInstanceContext,
    targetComponentInstanceId,
  );

  const scrollWrapperId = `scroll-wrapper-${instanceId}`;

  const getScrollWrapperElement = useCallback(() => {
    const scrollWrapperElement = document.getElementById(scrollWrapperId);

    return {
      scrollWrapperElement,
    };
  }, [scrollWrapperId]);

  return {
    scrollWrapperId,
    getScrollWrapperElement,
  };
};
