import { type ChipSelectionKeyDown } from '@/ui/input/types/ChipSelectionKeyDown';
import { type ChipSelectionKeyDownAction } from '@/ui/input/types/ChipSelectionKeyDownAction';

type GetChipSelectionKeyDownActionArgs = ChipSelectionKeyDown & {
  hasChips: boolean;
  hasSelection: boolean;
  hasSelectionFocus: boolean;
};

export const getChipSelectionKeyDownAction = ({
  key,
  isShiftPressed,
  isRepeat,
  isInputEmpty,
  isCaretAtStart,
  hasChips,
  hasSelection,
  hasSelectionFocus,
}: GetChipSelectionKeyDownActionArgs): ChipSelectionKeyDownAction | null => {
  switch (key) {
    case 'Backspace': {
      if (isRepeat) {
        return null;
      }

      if (hasSelection) {
        return 'remove';
      }

      return isInputEmpty ? 'move-left' : null;
    }
    case 'Delete':
      return hasSelection && !isRepeat ? 'remove' : null;
    case 'ArrowLeft': {
      if (!isCaretAtStart || !hasChips) {
        return null;
      }

      return isShiftPressed ? 'extend-left' : 'move-left';
    }
    case 'ArrowRight': {
      if (!hasSelectionFocus) {
        return null;
      }

      return isShiftPressed ? 'extend-right' : 'move-right';
    }
    case 'Escape':
      return hasSelection ? 'clear' : null;
    default:
      return null;
  }
};
