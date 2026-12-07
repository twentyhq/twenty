import { isDefined } from 'twenty-shared/utils';

import { type ChipSelection } from '@/ui/input/types/ChipSelection';

export const getChipSelectionRange = (
  chipKeys: string[],
  anchorIndex: number,
  focusIndex: number,
): ChipSelection | null => {
  const anchorKey = chipKeys[anchorIndex];
  const focusKey = chipKeys[focusIndex];

  if (!isDefined(anchorKey) || !isDefined(focusKey)) {
    return null;
  }

  return {
    anchorKey,
    focusKey,
    keys: chipKeys.slice(
      Math.min(anchorIndex, focusIndex),
      Math.max(anchorIndex, focusIndex) + 1,
    ),
  };
};
