import { isDefined } from 'twenty-shared/utils';

import { type ChipSelectionNavigationTarget } from '@/ui/input/types/ChipSelectionNavigationTarget';

type GetChipSelectionNavigationTargetArgs = {
  chipCount: number;
  selectionFocusIndex: number | null;
  selectionAnchorIndex: number | null;
  direction: -1 | 1;
  isExtending: boolean;
};

export const getChipSelectionNavigationTarget = ({
  chipCount,
  selectionFocusIndex,
  selectionAnchorIndex,
  direction,
  isExtending,
}: GetChipSelectionNavigationTargetArgs): ChipSelectionNavigationTarget => {
  if (chipCount === 0) {
    return { type: 'unchanged' };
  }

  const lastChipIndex = chipCount - 1;

  if (
    !isDefined(selectionFocusIndex) ||
    (isExtending && !isDefined(selectionAnchorIndex))
  ) {
    return direction === 1
      ? { type: 'unchanged' }
      : {
          type: 'range',
          anchorIndex: lastChipIndex,
          focusIndex: lastChipIndex,
        };
  }

  const nextFocusIndex = selectionFocusIndex + direction;

  if (isExtending && isDefined(selectionAnchorIndex)) {
    return {
      type: 'range',
      anchorIndex: selectionAnchorIndex,
      focusIndex: Math.min(Math.max(nextFocusIndex, 0), lastChipIndex),
    };
  }

  if (nextFocusIndex > lastChipIndex) {
    return { type: 'clear' };
  }

  const boundedIndex = Math.max(nextFocusIndex, 0);

  return { type: 'range', anchorIndex: boundedIndex, focusIndex: boundedIndex };
};
