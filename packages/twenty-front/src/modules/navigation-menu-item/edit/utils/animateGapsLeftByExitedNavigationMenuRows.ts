import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_ROW_MINIMUM_ANIMATED_OFFSET_IN_PX } from '@/navigation-menu-item/edit/constants/NavigationMenuRowMinimumAnimatedOffsetInPx';
import { type NavigationMenuRowSnapshot } from '@/navigation-menu-item/edit/types/NavigationMenuRowSnapshot';
import { animateNavigationMenuRow } from '@/navigation-menu-item/edit/utils/animateNavigationMenuRow';
import { getNavigationMenuRowTopInParent } from '@/navigation-menu-item/edit/utils/getNavigationMenuRowTopInParent';
import { isNavigationMenuRowAnimating } from '@/navigation-menu-item/edit/utils/isNavigationMenuRowAnimating';

export const animateGapsLeftByExitedNavigationMenuRows = ({
  exitedRows,
  enteredRows,
  durationInMs,
}: {
  exitedRows: NavigationMenuRowSnapshot[];
  enteredRows: NavigationMenuRowSnapshot[];
  durationInMs: number;
}) => {
  const changedElements = new Set(
    [...enteredRows, ...exitedRows].map(({ element }) => element),
  );

  for (const { followingElement, followingElementTop } of exitedRows) {
    if (
      !isDefined(followingElement) ||
      !followingElement.isConnected ||
      changedElements.has(followingElement) ||
      isNavigationMenuRowAnimating(followingElement)
    ) {
      continue;
    }

    const closedGap =
      followingElementTop - getNavigationMenuRowTopInParent(followingElement);

    if (closedGap < NAVIGATION_MENU_ROW_MINIMUM_ANIMATED_OFFSET_IN_PX) {
      continue;
    }

    const marginTop =
      parseFloat(getComputedStyle(followingElement).marginTop) || 0;

    animateNavigationMenuRow({
      element: followingElement,
      keyframes: [
        { marginTop: `${marginTop + closedGap}px` },
        { marginTop: `${marginTop}px` },
      ],
      durationInMs,
    });
  }
};
