import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_INSERTION_PREVIEW_ROW_KEY } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuInsertionPreviewRowKey';
import { NAVIGATION_MENU_ROW_ANIMATION_ID } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowAnimationId';
import { NAVIGATION_MENU_ROW_LIST_SELECTOR } from '@/navigation-menu-item/edit/animation/constants/NavigationMenuRowListSelector';
import { type NavigationMenuRowSnapshot } from '@/navigation-menu-item/edit/animation/types/NavigationMenuRowSnapshot';
import { animateEnteredNavigationMenuRows } from '@/navigation-menu-item/edit/animation/utils/animateEnteredNavigationMenuRows';
import { animateGapsLeftByExitedNavigationMenuRows } from '@/navigation-menu-item/edit/animation/utils/animateGapsLeftByExitedNavigationMenuRows';
import { animateNavigationMenuRow } from '@/navigation-menu-item/edit/animation/utils/animateNavigationMenuRow';
import { animateReorderedNavigationMenuRows } from '@/navigation-menu-item/edit/animation/utils/animateReorderedNavigationMenuRows';
import { getNavigationMenuRowSnapshotByKey } from '@/navigation-menu-item/edit/animation/utils/getNavigationMenuRowSnapshotByKey';

const INSERTION_PREVIEW_REPLACEMENT_START_OPACITY = 0.4;

const isRowElementIn = (
  row: NavigationMenuRowSnapshot,
  rowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>,
) => row.element === rowSnapshotByKey.get(row.key)?.element;

type NavigationMenuRowSlot = Pick<
  NavigationMenuRowSnapshot,
  'listElement' | 'followingElement'
>;

const isInSlotOf = ({
  row,
  slotRow,
}: {
  row: NavigationMenuRowSlot;
  slotRow: NavigationMenuRowSlot;
}) => {
  if (row.listElement !== slotRow.listElement) {
    return false;
  }

  if (!isDefined(row.followingElement)) {
    return !isDefined(slotRow.followingElement);
  }

  return row.followingElement.contains(slotRow.followingElement);
};

const playNavigationMenuRowsChange = ({
  previousRowSnapshotByKey,
  previousListElements,
  durationInMs,
  insertionPreviewReplacementDurationInMs,
}: {
  previousRowSnapshotByKey: Map<string, NavigationMenuRowSnapshot>;
  previousListElements: Set<HTMLElement>;
  durationInMs: number;
  insertionPreviewReplacementDurationInMs: number;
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

  const exitedInsertionPreview = exitedRows.find(
    ({ key }) => key === NAVIGATION_MENU_INSERTION_PREVIEW_ROW_KEY,
  );
  const rowReplacingInsertionPreview = isDefined(exitedInsertionPreview)
    ? enteredRows.find((enteredRow) =>
        isInSlotOf({ row: enteredRow, slotRow: exitedInsertionPreview }),
      )
    : undefined;
  const isInsertionPreviewReplaced = isDefined(rowReplacingInsertionPreview);

  animateEnteredNavigationMenuRows({
    enteredRows: enteredRows.filter(
      (row) => row !== rowReplacingInsertionPreview,
    ),
    previousListElements,
    durationInMs,
  });
  animateGapsLeftByExitedNavigationMenuRows({
    exitedRows: isInsertionPreviewReplaced
      ? exitedRows.filter((row) => row !== exitedInsertionPreview)
      : exitedRows,
    enteredRows,
    durationInMs,
  });

  if (isDefined(rowReplacingInsertionPreview)) {
    animateNavigationMenuRow({
      element: rowReplacingInsertionPreview.element,
      keyframes: [
        { opacity: INSERTION_PREVIEW_REPLACEMENT_START_OPACITY },
        { opacity: 1 },
      ],
      durationInMs: insertionPreviewReplacementDurationInMs,
    });
  }

  animateReorderedNavigationMenuRows({
    keptRows,
    previousRowSnapshotByKey,
    durationInMs,
  });
};

export const animateNavigationMenuRowsChange = <TResult>({
  change,
  durationInMs,
  insertionPreviewReplacementDurationInMs,
}: {
  change: () => TResult;
  durationInMs: number;
  insertionPreviewReplacementDurationInMs: number;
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
      insertionPreviewReplacementDurationInMs,
    }),
  );

  return result;
};
