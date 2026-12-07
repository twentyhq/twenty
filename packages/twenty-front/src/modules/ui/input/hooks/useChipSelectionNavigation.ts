type UseChipSelectionNavigationArgs = {
  chipKeys: string[];
  selectionFocusIndex: number | null;
  selectionAnchorIndex: number | null;
  selectChipRange: (anchorIndex: number, focusIndex: number) => void;
  clearChipSelection: () => void;
};

export const useChipSelectionNavigation = ({
  chipKeys,
  selectionFocusIndex,
  selectionAnchorIndex,
  selectChipRange,
  clearChipSelection,
}: UseChipSelectionNavigationArgs) => {
  const lastChipIndex = chipKeys.length - 1;

  const moveChipSelection = (direction: -1 | 1): number | null => {
    if (chipKeys.length === 0) {
      return null;
    }

    if (selectionFocusIndex === null) {
      if (direction === 1) {
        return null;
      }

      selectChipRange(lastChipIndex, lastChipIndex);
      return lastChipIndex;
    }

    const nextIndex = selectionFocusIndex + direction;

    if (nextIndex > lastChipIndex) {
      clearChipSelection();
      return null;
    }

    const boundedIndex = Math.max(nextIndex, 0);
    selectChipRange(boundedIndex, boundedIndex);
    return boundedIndex;
  };

  const extendChipSelection = (direction: -1 | 1): number | null => {
    if (chipKeys.length === 0) {
      return null;
    }

    if (selectionFocusIndex === null || selectionAnchorIndex === null) {
      if (direction === 1) {
        return null;
      }

      selectChipRange(lastChipIndex, lastChipIndex);
      return lastChipIndex;
    }

    const nextFocusIndex = Math.min(
      Math.max(selectionFocusIndex + direction, 0),
      lastChipIndex,
    );

    selectChipRange(selectionAnchorIndex, nextFocusIndex);
    return nextFocusIndex;
  };

  return { moveChipSelection, extendChipSelection };
};
