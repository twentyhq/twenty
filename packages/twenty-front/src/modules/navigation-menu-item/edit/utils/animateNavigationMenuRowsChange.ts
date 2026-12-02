import { NAVIGATION_MENU_ROW_ANIMATION_ID } from '@/navigation-menu-item/edit/constants/NavigationMenuRowAnimationId';
import { NAVIGATION_MENU_ROW_LIST_SELECTOR } from '@/navigation-menu-item/edit/constants/NavigationMenuRowListSelector';
import { type NavigationMenuRowSnapshot } from '@/navigation-menu-item/edit/types/NavigationMenuRowSnapshot';
import { animateEnteredNavigationMenuRows } from '@/navigation-menu-item/edit/utils/animateEnteredNavigationMenuRows';
import { animateGapsLeftByExitedNavigationMenuRows } from '@/navigation-menu-item/edit/utils/animateGapsLeftByExitedNavigationMenuRows';
import { animateReorderedNavigationMenuRows } from '@/navigation-menu-item/edit/utils/animateReorderedNavigationMenuRows';
import { getNavigationMenuRowSnapshotByKey } from '@/navigation-menu-item/edit/utils/getNavigationMenuRowSnapshotByKey';

const playNavigationMenuRowsChange = ({
  previousRowSnapshotByKey,
  previousListElements,
  durationInMs,
}: {
  previousRowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>;
  previousListElements: Set<HTMLElement>;
  durationInMs: number;
}) => {
  const rowSnapshotByKey = getNavigationMenuRowSnapshotByKey();
  const rows = [...rowSnapshotByKey.values()];
  const isKeptRow = (row: NavigationMenuRowSnapshot) =>
    row.element === previousRowSnapshotByKey.get(row.key)?.element;
  const enteredRows = rows.filter((row) => !isKeptRow(row));
  const keptRows = rows.filter(isKeptRow);
  const exitedRows = [...previousRowSnapshotByKey.values()].filter(
    (previousRow) =>
      previousRow.element !== rowSnapshotByKey.get(previousRow.key)?.element,
  );

  animateEnteredNavigationMenuRows({
    enteredRows,
    previousListElements,
    durationInMs,
  });
  animateGapsLeftByExitedNavigationMenuRows({
    exitedRows,
    enteredRows,
    durationInMs,
  });
  animateReorderedNavigationMenuRows({
    keptRows,
    previousRowSnapshotByKey,
    durationInMs,
  });
};

export const animateNavigationMenuRowsChange = <TResult>({
  change,
  durationInMs,
}: {
  change: () => TResult;
  durationInMs: number;
}): TResult => {
  for (const animation of document.getAnimations()) {
    if (animation.id === NAVIGATION_MENU_ROW_ANIMATION_ID) {
      animation.finish();
    }
  }

  const previousRowSnapshotByKey = getNavigationMenuRowSnapshotByKey();
  const previousListElements = new Set(
    document.querySelectorAll<HTMLElement>(NAVIGATION_MENU_ROW_LIST_SELECTOR),
  );

  const result = change();

  requestAnimationFrame(() =>
    playNavigationMenuRowsChange({
      previousRowSnapshotByKey,
      previousListElements,
      durationInMs,
    }),
  );

  return result;
};
