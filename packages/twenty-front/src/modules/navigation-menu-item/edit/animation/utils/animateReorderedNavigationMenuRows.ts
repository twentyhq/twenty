import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_ROW_MINIMUM_ANIMATED_OFFSET_IN_PX } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowMinimumAnimatedOffsetInPx';
import { type NavigationMenuRowSnapshot } from '@/navigation-menu-item/edit/animation/types/NavigationMenuRowSnapshot';
import { animateNavigationMenuRow } from '@/navigation-menu-item/edit/animation/utils/animateNavigationMenuRow';
import { isNavigationMenuRowAnimating } from '@/navigation-menu-item/edit/animation/utils/isNavigationMenuRowAnimating';

const getRowKeysFromTopToBottom = (rows: NavigationMenuRowSnapshot[]) =>
  rows.toSorted((rowA, rowB) => rowA.top - rowB.top).map(({ key }) => key);

const animateReorderedSiblingRows = ({
  siblingRows,
  previousRowSnapshotByKey,
  durationInMs,
}: {
  siblingRows: NavigationMenuRowSnapshot[];
  previousRowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>;
  durationInMs: number;
}) => {
  const previousSiblingRows = siblingRows
    .map(({ key }) => previousRowSnapshotByKey.get(key))
    .filter(isDefined);

  if (
    getRowKeysFromTopToBottom(previousSiblingRows).join() ===
    getRowKeysFromTopToBottom(siblingRows).join()
  ) {
    return;
  }

  for (const { key, element, top } of siblingRows) {
    const offset = (previousRowSnapshotByKey.get(key)?.top ?? top) - top;

    if (
      Math.abs(offset) < NAVIGATION_MENU_ROW_MINIMUM_ANIMATED_OFFSET_IN_PX ||
      isNavigationMenuRowAnimating(element)
    ) {
      continue;
    }

    animateNavigationMenuRow({
      element,
      keyframes: [
        { transform: `translateY(${offset}px)` },
        { transform: 'translateY(0)' },
      ],
      durationInMs,
    });
  }
};

export const animateReorderedNavigationMenuRows = ({
  keptRows,
  previousRowSnapshotByKey,
  durationInMs,
}: {
  keptRows: NavigationMenuRowSnapshot[];
  previousRowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>;
  durationInMs: number;
}) => {
  const parentElements = new Set(
    keptRows.map(({ parentElement }) => parentElement),
  );

  for (const parentElement of parentElements) {
    animateReorderedSiblingRows({
      siblingRows: keptRows.filter(
        (row) => row.parentElement === parentElement,
      ),
      previousRowSnapshotByKey,
      durationInMs,
    });
  }
};
