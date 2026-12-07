import { isDefined } from 'twenty-shared/utils';

import { type ChipSelectionKeyDown } from '@/ui/input/types/ChipSelectionKeyDown';
import { type ChipSelectionKeyDownResult } from '@/ui/input/types/ChipSelectionKeyDownResult';
import { getChipSelectionKeyDownAction } from '@/ui/input/utils/getChipSelectionKeyDownAction';

type UseChipSelectionKeyDownArgs = {
  chipKeys: string[];
  selectedChipIndices: number[];
  selectionFocusIndex: number | null;
  clearChipSelection: () => void;
  removeSelectedChips: () => void;
  moveChipSelection: (direction: -1 | 1) => number | null;
  extendChipSelection: (direction: -1 | 1) => number | null;
};

export const useChipSelectionKeyDown = ({
  chipKeys,
  selectedChipIndices,
  selectionFocusIndex,
  clearChipSelection,
  removeSelectedChips,
  moveChipSelection,
  extendChipSelection,
}: UseChipSelectionKeyDownArgs) => {
  const handleChipSelectionKeyDown = (
    chipSelectionKeyDown: ChipSelectionKeyDown,
  ): ChipSelectionKeyDownResult => {
    const action = getChipSelectionKeyDownAction({
      ...chipSelectionKeyDown,
      hasChips: chipKeys.length > 0,
      hasSelection: selectedChipIndices.length > 0,
      hasSelectionFocus: isDefined(selectionFocusIndex),
    });

    switch (action) {
      case 'remove':
        removeSelectedChips();
        return { isHandled: true, focusIndex: null };
      case 'clear':
        clearChipSelection();
        return { isHandled: true, focusIndex: null };
      case 'move-left':
        return { isHandled: true, focusIndex: moveChipSelection(-1) };
      case 'move-right':
        return { isHandled: true, focusIndex: moveChipSelection(1) };
      case 'extend-left':
        return { isHandled: true, focusIndex: extendChipSelection(-1) };
      case 'extend-right':
        return { isHandled: true, focusIndex: extendChipSelection(1) };
      default:
        return { isHandled: false };
    }
  };

  return { handleChipSelectionKeyDown };
};
