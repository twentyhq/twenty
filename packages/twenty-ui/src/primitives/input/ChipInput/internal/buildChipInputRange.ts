import { isDefined } from '@ui/utilities/utils/isDefined';

import { type ChipInputSelection } from '../types/ChipInputSelection';

export const buildChipInputRange = ({
  chipKeys,
  anchorIndex,
  focusIndex,
}: {
  chipKeys: string[];
  anchorIndex: number;
  focusIndex: number;
}): ChipInputSelection | null => {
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
