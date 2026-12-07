import { type ChipSelectionNavigationTarget } from '@/ui/input/types/ChipSelectionNavigationTarget';
import { getChipSelectionNavigationTarget } from '@/ui/input/utils/getChipSelectionNavigationTarget';

type UseChipSelectionNavigationArgs = {
  chipKeys: string[];
  selectionFocusIndex: number | null;
  selectionAnchorIndex: number | null;
  selectChipRange: (range: { anchorIndex: number; focusIndex: number }) => void;
  clearChipSelection: () => void;
};

export const useChipSelectionNavigation = ({
  chipKeys,
  selectionFocusIndex,
  selectionAnchorIndex,
  selectChipRange,
  clearChipSelection,
}: UseChipSelectionNavigationArgs) => {
  const applyNavigationTarget = (
    navigationTarget: ChipSelectionNavigationTarget,
  ): number | null => {
    switch (navigationTarget.type) {
      case 'range': {
        const { anchorIndex, focusIndex } = navigationTarget;

        selectChipRange({ anchorIndex, focusIndex });
        return focusIndex;
      }
      case 'clear':
        clearChipSelection();
        return null;
      default:
        return null;
    }
  };

  const navigateChipSelection = ({
    direction,
    isExtending,
  }: {
    direction: -1 | 1;
    isExtending: boolean;
  }) =>
    applyNavigationTarget(
      getChipSelectionNavigationTarget({
        chipCount: chipKeys.length,
        selectionFocusIndex,
        selectionAnchorIndex,
        direction,
        isExtending,
      }),
    );

  const moveChipSelection = (direction: -1 | 1) =>
    navigateChipSelection({ direction, isExtending: false });

  const extendChipSelection = (direction: -1 | 1) =>
    navigateChipSelection({ direction, isExtending: true });

  return { moveChipSelection, extendChipSelection };
};
