import { isDefined } from 'twenty-shared/utils';

import { type ChipSelection } from '@/ui/input/types/ChipSelection';

type GetSelectedChipIndicesArgs = {
  chipKeys: string[];
  chipSelection: ChipSelection | null;
};

export const getSelectedChipIndices = ({
  chipKeys,
  chipSelection,
}: GetSelectedChipIndicesArgs): number[] => {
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
