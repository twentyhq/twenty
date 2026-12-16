import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useEffect, useRef } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

// Tooltips hide after a grace period so the pointer can travel into them.
export const useDelayedCallback = (callback: () => void, delayMs: number) => {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stableCallback = useStableCallback(callback);

  const cancel = useStableCallback(() => {
    if (isDefined(timeoutRef.current)) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  });

  const schedule = useStableCallback(() => {
    cancel();
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      stableCallback();
    }, delayMs);
  });

  useEffect(() => cancel, [cancel]);

  return { schedule, cancel };
};
