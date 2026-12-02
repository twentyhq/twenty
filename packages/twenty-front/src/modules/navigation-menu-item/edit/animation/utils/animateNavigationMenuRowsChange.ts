import { NAVIGATION_MENU_ROW_ANIMATION_ID } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowAnimationId';
import { NAVIGATION_MENU_ROW_LIST_SELECTOR } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowListSelector';
import { type NavigationMenuRowSnapshot } from '@/navigation-menu-item/edit/animation/types/NavigationMenuRowSnapshot';
import { animateEnteredNavigationMenuRows } from '@/navigation-menu-item/edit/animation/utils/animateEnteredNavigationMenuRows';
import { animateGapsLeftByExitedNavigationMenuRows } from '@/navigation-menu-item/edit/animation/utils/animateGapsLeftByExitedNavigationMenuRows';
import { animateReorderedNavigationMenuRows } from '@/navigation-menu-item/edit/animation/utils/animateReorderedNavigationMenuRows';
import { getNavigationMenuRowSnapshotByKey } from '@/navigation-menu-item/edit/animation/utils/getNavigationMenuRowSnapshotByKey';

const isRowElementIn = (
  row: NavigationMenuRowSnapshot,
  rowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>,
) => row.element === rowSnapshotByKey.get(row.key)?.element;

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
  const enteredRows = rows.filter(
    (row) => !isRowElementIn(row, previousRowSnapshotByKey),
  );
  const keptRows = rows.filter((row) =>
    isRowElementIn(row, previousRowSnapshotByKey),
  );
  const exitedRows = [...previousRowSnapshotByKey.values()].filter(
    (previousRow) => !isRowElementIn(previousRow, rowSnapshotByKey),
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
