import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_DRAWER_TAB_REFLOW_ANIMATION_ID } from '@/navigation/animation/constants/NavigationDrawerTabReflowAnimationId';
import { type NavigationDrawerTabCell } from '@/navigation/animation/types/NavigationDrawerTabCell';
import { type NavigationDrawerTabPosition } from '@/navigation/animation/types/NavigationDrawerTabPosition';

const stopReflowAndGetRemainingOffset = (element: HTMLElement) => {
  const visualPosition = element.getBoundingClientRect();

  for (const animation of element.getAnimations()) {
    if (animation.id === NAVIGATION_DRAWER_TAB_REFLOW_ANIMATION_ID) {
      animation.cancel();
    }
  }

  const layoutPosition = element.getBoundingClientRect();

  return {
    left: visualPosition.left - layoutPosition.left,
    top: visualPosition.top - layoutPosition.top,
  };
};

export const animateNavigationDrawerTabReflow = ({
  tabCells,
  previousPositionByTabKey,
  durationInMs,
}: {
  tabCells: NavigationDrawerTabCell[];
  previousPositionByTabKey: Map<string, NavigationDrawerTabPosition>;
  durationInMs: number;
}) => {
  const timing = { duration: durationInMs, easing: 'ease-in-out' };

  for (const { tabKey, element, isDragPlaceholder } of tabCells) {
    if (isDragPlaceholder) {
      continue;
    }

    const previousPosition = previousPositionByTabKey.get(tabKey);

    if (!isDefined(previousPosition)) {
      element.animate([{ opacity: 0 }, { opacity: 1 }], timing);
      continue;
    }

    const remainingOffset = stopReflowAndGetRemainingOffset(element);
    const offsetX =
      previousPosition.left - element.offsetLeft + remainingOffset.left;
    const offsetY =
      previousPosition.top - element.offsetTop + remainingOffset.top;

    if (offsetX === 0 && offsetY === 0) {
      continue;
    }

    const animation = element.animate(
      [
        { transform: `translate(${offsetX}px, ${offsetY}px)` },
        { transform: 'translate(0, 0)' },
      ],
      timing,
    );

    animation.id = NAVIGATION_DRAWER_TAB_REFLOW_ANIMATION_ID;
  }
};
