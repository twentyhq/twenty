import { isDefined } from '@ui/utilities/utils/isDefined';

import { type ChipsComboboxSelection } from '../types/ChipsComboboxSelection';

export const getToggledChipsComboboxSelection = ({
  selection,
  chipKey,
}: {
  selection: ChipsComboboxSelection | null;
  chipKey: string;
}): ChipsComboboxSelection | null => {
  if (!isDefined(selection)) {
    return { anchorKey: chipKey, focusKey: chipKey, keys: [chipKey] };
  }

  if (!selection.keys.includes(chipKey)) {
    return {
      anchorKey: chipKey,
      focusKey: chipKey,
      keys: [...selection.keys, chipKey],
    };
  }

  const remainingKeys = selection.keys.filter((key) => key !== chipKey);
  const fallbackKey = remainingKeys[remainingKeys.length - 1];

  if (!isDefined(fallbackKey)) {
    return null;
  }

  return {
    anchorKey:
      selection.anchorKey === chipKey ? fallbackKey : selection.anchorKey,
    focusKey: selection.focusKey === chipKey ? fallbackKey : selection.focusKey,
    keys: remainingKeys,
  };
};
