import { useMemo, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useChipSelectionAnnouncement } from '@/ui/input/hooks/useChipSelectionAnnouncement';
import { type ChipSelection } from '@/ui/input/types/ChipSelection';
import { getChipIndexByKey } from '@/ui/input/utils/getChipIndexByKey';
import { getChipSelectionRange } from '@/ui/input/utils/getChipSelectionRange';
import { getSelectedChipIndices } from '@/ui/input/utils/getSelectedChipIndices';
import { getToggledChipSelection } from '@/ui/input/utils/getToggledChipSelection';

type UseChipSelectionArgs = {
  chipKeys: string[];
  getChipLabel: (chipKey: string) => string;
  onRemoveChipIndices: (chipIndices: number[]) => void;
};

export const useChipSelection = ({
  chipKeys,
  getChipLabel,
  onRemoveChipIndices,
}: UseChipSelectionArgs) => {
  const [chipSelection, setChipSelection] = useState<ChipSelection | null>(
    null,
  );
  const {
    chipSelectionAnnouncement,
    announceChipSelection,
    announceChipRemoval,
  } = useChipSelectionAnnouncement({ getChipLabel });

  const selectedChipIndices = useMemo(
    () => getSelectedChipIndices({ chipKeys, chipSelection }),
    [chipKeys, chipSelection],
  );
  const selectionFocusIndex = getChipIndexByKey({
    chipKeys,
    chipKey: chipSelection?.focusKey,
  });
  const selectionAnchorIndex = getChipIndexByKey({
    chipKeys,
    chipKey: chipSelection?.anchorKey,
  });

  const updateChipSelection = (nextChipSelection: ChipSelection | null) => {
    setChipSelection(nextChipSelection);
    announceChipSelection(nextChipSelection);
  };

  const clearChipSelection = () => {
    updateChipSelection(null);
  };

  const selectChipRange = ({
    anchorIndex,
    focusIndex,
  }: {
    anchorIndex: number;
    focusIndex: number;
  }) => {
    updateChipSelection(
      getChipSelectionRange({ chipKeys, anchorIndex, focusIndex }),
    );
  };

  const selectChipAtIndex = (chipIndex: number) => {
    selectChipRange({ anchorIndex: chipIndex, focusIndex: chipIndex });
  };

  const extendChipSelectionToIndex = (chipIndex: number) => {
    selectChipRange({
      anchorIndex: selectionAnchorIndex ?? chipIndex,
      focusIndex: chipIndex,
    });
  };

  const toggleChipSelectionAtIndex = (chipIndex: number) => {
    const chipKey = chipKeys[chipIndex];

    if (!isDefined(chipKey)) {
      return;
    }

    updateChipSelection(getToggledChipSelection({ chipSelection, chipKey }));
  };

  const removeSelectedChips = () => {
    if (selectedChipIndices.length === 0) {
      return;
    }

    onRemoveChipIndices(selectedChipIndices);

    const indexBeforeRemoved = Math.min(...selectedChipIndices) - 1;
    const nextChipSelection = getChipSelectionRange({
      chipKeys,
      anchorIndex: indexBeforeRemoved,
      focusIndex: indexBeforeRemoved,
    });

    setChipSelection(nextChipSelection);
    announceChipRemoval({
      removedChipKeys: selectedChipIndices.map(
        (chipIndex) => chipKeys[chipIndex],
      ),
      nextChipSelection,
    });
  };

  return {
    chipSelectionAnnouncement,
    selectedChipIndices,
    selectionFocusIndex,
    selectionAnchorIndex,
    clearChipSelection,
    selectChipRange,
    selectChipAtIndex,
    extendChipSelectionToIndex,
    toggleChipSelectionAtIndex,
    removeSelectedChips,
  };
};
