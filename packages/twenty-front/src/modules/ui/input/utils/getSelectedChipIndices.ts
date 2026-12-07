import { isDefined } from 'twenty-shared/utils';

import { type ChipSelection } from '@/ui/input/types/ChipSelection';

export const getSelectedChipIndices = (
  chipKeys: string[],
  chipSelection: ChipSelection | null,
): number[] => {
  if (!isDefined(chipSelection)) {
    return [];
  }

  const selectedKeys = new Set(chipSelection.keys);

  return chipKeys.reduce<number[]>((indices, chipKey, index) => {
    if (selectedKeys.has(chipKey)) {
      indices.push(index);
    }

    return indices;
  }, []);
};
