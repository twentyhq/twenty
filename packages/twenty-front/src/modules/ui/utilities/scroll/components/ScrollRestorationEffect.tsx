import { useEffect, useLayoutEffect } from 'react';

import { useScrollRestoration } from '@/ui/utilities/scroll/hooks/useScrollRestoration';

type ScrollRestorationEffectProps =
  | { source: 'component-state' }
  | { source: 'session-storage'; pathname: string };

export const ScrollRestorationEffect = (
  props: ScrollRestorationEffectProps,
) => {
  const { restoreScrollPosition, subscribeToScrollPosition } =
    useScrollRestoration(
      props.source === 'session-storage' ? props.pathname : undefined,
    );

  useLayoutEffect(() => restoreScrollPosition(), [restoreScrollPosition]);
  useEffect(() => subscribeToScrollPosition(), [subscribeToScrollPosition]);

  return null;
};
