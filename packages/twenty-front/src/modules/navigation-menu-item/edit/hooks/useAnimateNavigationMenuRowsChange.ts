import { useReducedMotion } from 'framer-motion';
import { useCallback } from 'react';
import { useTheme } from 'twenty-ui/theme';

import { animateNavigationMenuRowsChange as animateRowsChange } from '@/navigation-menu-item/edit/utils/animateNavigationMenuRowsChange';

export const useAnimateNavigationMenuRowsChange = () => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const durationInMs = theme.animation.duration.normal * 1000;

  const animateNavigationMenuRowsChange = useCallback(
    <TResult>(change: () => TResult): TResult =>
      shouldReduceMotion
        ? change()
        : animateRowsChange({ change, durationInMs }),
    [durationInMs, shouldReduceMotion],
  );

  return { animateNavigationMenuRowsChange };
};
