import { useEffect, useState } from 'react';

import { createAnimationFrameLoop } from '@/platform/motion';

export function useStepAutoplayTime(autoplay: boolean, durationMs: number) {
  const [swipeTime, setSwipeTime] = useState(0);

  useEffect(() => {
    if (!autoplay) {
      setSwipeTime(0);
      return;
    }
    const start = performance.now();
    const loop = createAnimationFrameLoop({
      onFrame: (now) => {
        const elapsed = Math.min(now - start, durationMs);
        setSwipeTime(elapsed);
        return elapsed < durationMs;
      },
    });
    loop.start();
    return loop.stop;
  }, [autoplay, durationMs]);

  return swipeTime;
}
