import { isDefined } from 'twenty-shared/utils';

import { type ChipSelection } from '@/ui/input/types/ChipSelection';

type GetToggledChipSelectionArgs = {
  chipSelection: ChipSelection | null;
  chipKey: string;
};

export const getToggledChipSelection = ({
  chipSelection,
  chipKey,
}: GetToggledChipSelectionArgs): ChipSelection | null => {
  if (!isDefined(chipSelection)) {
    return { anchorKey: chipKey, focusKey: chipKey, keys: [chipKey] };
  }

  if (!chipSelection.keys.includes(chipKey)) {
    return {
      anchorKey: chipKey,
      focusKey: chipKey,
      keys: [...chipSelection.keys, chipKey],
    };
  }

  const remainingKeys = chipSelection.keys.filter((key) => key !== chipKey);

  if (remainingKeys.length === 0) {
    return null;
  }

  const fallbackKey = remainingKeys[remainingKeys.length - 1];

  return {
    anchorKey:
      chipSelection.anchorKey === chipKey
        ? fallbackKey
        : chipSelection.anchorKey,
    focusKey:
      chipSelection.focusKey === chipKey ? fallbackKey : chipSelection.focusKey,
    keys: remainingKeys,
  };
};
