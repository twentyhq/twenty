import { useReducedMotion } from 'framer-motion';
import { useCallback } from 'react';
import { useTheme } from 'twenty-ui/theme';

import { type NavigationMenuItemSection } from '@/navigation-menu-item/common/types/NavigationMenuItemSection';
import { animateNavigationMenuRowsChange as animateRowsChange } from '@/navigation-menu-item/edit/animation/utils/animateNavigationMenuRowsChange';

export const useAnimateNavigationMenuRowsChange = (
  section: NavigationMenuItemSection,
) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const isAnimated = section === 'workspace' && !shouldReduceMotion;
  const durationInMs = theme.animation.duration.normal * 1000;
  const insertionPreviewReplacementDurationInMs =
    theme.animation.duration.fast * 1000;

  const animateNavigationMenuRowsChange = useCallback(
    <TResult>(change: () => TResult): TResult =>
      isAnimated
        ? animateRowsChange({
            change,
            durationInMs,
            insertionPreviewReplacementDurationInMs,
          })
        : change(),
    [durationInMs, insertionPreviewReplacementDurationInMs, isAnimated],
  );

  return { animateNavigationMenuRowsChange };
};
