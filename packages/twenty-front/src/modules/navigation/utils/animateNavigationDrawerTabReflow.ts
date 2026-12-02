import { isDefined } from 'twenty-shared/utils';

import { type NavigationDrawerTabCell } from '@/navigation/types/NavigationDrawerTabCell';
import { type NavigationDrawerTabPosition } from '@/navigation/types/NavigationDrawerTabPosition';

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

    const offsetX = previousPosition.left - element.offsetLeft;
    const offsetY = previousPosition.top - element.offsetTop;

    if (offsetX === 0 && offsetY === 0) {
      continue;
    }

    element.animate(
      [
        { transform: `translate(${offsetX}px, ${offsetY}px)` },
        { transform: 'translate(0, 0)' },
      ],
      timing,
    );
  }
};
