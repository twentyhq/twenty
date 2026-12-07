import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useMemo, useState } from 'react';

import { type ChipSelection } from '@/ui/input/types/ChipSelection';
import { type ChipSelectionKeyDownResult } from '@/ui/input/types/ChipSelectionKeyDownResult';

type UseChipSelectionArgs = {
  chipKeys: string[];
  getChipLabel: (chipKey: string) => string;
  onRemoveChipIndices: (chipIndices: number[]) => void;
};

type HandleChipSelectionKeyDownArgs = {
  key: string;
  isShiftPressed: boolean;
  isRepeat: boolean;
  isInputEmpty: boolean;
  isCaretAtStart: boolean;
};

const NOT_HANDLED: ChipSelectionKeyDownResult = { isHandled: false };

export const useChipSelection = ({
  chipKeys,
  getChipLabel,
  onRemoveChipIndices,
}: UseChipSelectionArgs) => {
  const { t } = useLingui();
  const [chipSelection, setChipSelection] = useState<ChipSelection | null>(
    null,
  );
  const [chipSelectionAnnouncement, setChipSelectionAnnouncement] =
    useState('');

  const selectedChipIndices = useMemo(() => {
    if (chipSelection === null) {
      return [];
    }

    const selectedKeys = new Set(chipSelection.keys);

    return chipKeys.reduce<number[]>((indices, chipKey, index) => {
      if (selectedKeys.has(chipKey)) {
        indices.push(index);
      }

      return indices;
    }, []);
  }, [chipSelection, chipKeys]);

  const findKeyIndex = (chipKey: string | undefined): number | null => {
    if (chipKey === undefined) {
      return null;
    }

    const index = chipKeys.indexOf(chipKey);

    return index === -1 ? null : index;
  };

  const selectionFocusIndex = findKeyIndex(chipSelection?.focusKey);
  const selectionAnchorIndex = findKeyIndex(chipSelection?.anchorKey);

  const buildSelection = (
    anchorIndex: number,
    focusIndex: number,
  ): ChipSelection | null => {
    const anchorKey = chipKeys[anchorIndex];
    const focusKey = chipKeys[focusIndex];

    if (anchorKey === undefined || focusKey === undefined) {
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

  const describeChips = (keys: string[]) => {
    const count = keys.length;

    return count === 1 ? getChipLabel(keys[0]) : t`${count} recipients`;
  };

  const describeSelection = (nextSelection: ChipSelection | null) => {
    if (nextSelection === null) {
      return '';
    }

    const selectedChips = describeChips(nextSelection.keys);

    return t`${selectedChips} selected. Press Backspace to remove.`;
  };

  const updateChipSelection = (nextSelection: ChipSelection | null) => {
    setChipSelection(nextSelection);
    setChipSelectionAnnouncement(describeSelection(nextSelection));
  };

  const clearChipSelection = () => {
    updateChipSelection(null);
  };

  const selectChipAtIndex = (chipIndex: number) => {
    updateChipSelection(buildSelection(chipIndex, chipIndex));
  };

  const extendChipSelectionToIndex = (chipIndex: number) => {
    updateChipSelection(
      buildSelection(selectionAnchorIndex ?? chipIndex, chipIndex),
    );
  };

  const getToggledSelection = (
    previousSelection: ChipSelection | null,
    chipKey: string,
  ): ChipSelection | null => {
    if (previousSelection === null) {
      return { anchorKey: chipKey, focusKey: chipKey, keys: [chipKey] };
    }

    const isAlreadySelected = previousSelection.keys.includes(chipKey);

    if (!isAlreadySelected) {
      return {
        anchorKey: chipKey,
        focusKey: chipKey,
        keys: [...previousSelection.keys, chipKey],
      };
    }

    const nextKeys = previousSelection.keys.filter((key) => key !== chipKey);

    if (nextKeys.length === 0) {
      return null;
    }

    const fallbackKey = nextKeys[nextKeys.length - 1];

    return {
      anchorKey:
        previousSelection.anchorKey === chipKey
          ? fallbackKey
          : previousSelection.anchorKey,
      focusKey:
        previousSelection.focusKey === chipKey
          ? fallbackKey
          : previousSelection.focusKey,
      keys: nextKeys,
    };
  };

  const toggleChipSelectionAtIndex = (chipIndex: number) => {
    const chipKey = chipKeys[chipIndex];

    if (chipKey === undefined) {
      return;
    }

    updateChipSelection(getToggledSelection(chipSelection, chipKey));
  };

  const removeSelectedChips = () => {
    if (selectedChipIndices.length === 0) {
      return;
    }

    onRemoveChipIndices(selectedChipIndices);

    const removedChips = describeChips(
      selectedChipIndices.map((chipIndex) => chipKeys[chipIndex]),
    );
    const indexBeforeRemoved = Math.min(...selectedChipIndices) - 1;
    const keyBeforeRemoved = chipKeys[indexBeforeRemoved];
    const nextSelection: ChipSelection | null =
      keyBeforeRemoved === undefined
        ? null
        : {
            anchorKey: keyBeforeRemoved,
            focusKey: keyBeforeRemoved,
            keys: [keyBeforeRemoved],
          };

    setChipSelection(nextSelection);
    setChipSelectionAnnouncement(
      [t`${removedChips} removed.`, describeSelection(nextSelection)]
        .filter(isNonEmptyString)
        .join(' '),
    );
  };

  const moveChipSelection = (direction: -1 | 1): number | null => {
    if (chipKeys.length === 0) {
      return null;
    }

    if (selectionFocusIndex === null) {
      if (direction === 1) {
        return null;
      }

      const lastIndex = chipKeys.length - 1;
      selectChipAtIndex(lastIndex);
      return lastIndex;
    }

    const nextIndex = selectionFocusIndex + direction;

    if (nextIndex >= chipKeys.length) {
      updateChipSelection(null);
      return null;
    }

    const boundedIndex = Math.max(nextIndex, 0);
    selectChipAtIndex(boundedIndex);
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

      const lastIndex = chipKeys.length - 1;
      selectChipAtIndex(lastIndex);
      return lastIndex;
    }

    const nextFocusIndex = Math.min(
      Math.max(selectionFocusIndex + direction, 0),
      chipKeys.length - 1,
    );

    updateChipSelection(buildSelection(selectionAnchorIndex, nextFocusIndex));

    return nextFocusIndex;
  };

  const handleChipSelectionKeyDown = ({
    key,
    isShiftPressed,
    isRepeat,
    isInputEmpty,
    isCaretAtStart,
  }: HandleChipSelectionKeyDownArgs): ChipSelectionKeyDownResult => {
    const hasSelection = selectedChipIndices.length > 0;
    const isDeletionKey = key === 'Backspace' || key === 'Delete';

    if (isDeletionKey && isRepeat) {
      return NOT_HANDLED;
    }

    switch (key) {
      case 'Backspace': {
        if (hasSelection) {
          removeSelectedChips();
          return { isHandled: true, focusIndex: null };
        }

        if (!isInputEmpty) {
          return NOT_HANDLED;
        }

        return { isHandled: true, focusIndex: moveChipSelection(-1) };
      }
      case 'Delete': {
        if (!hasSelection) {
          return NOT_HANDLED;
        }

        removeSelectedChips();
        return { isHandled: true, focusIndex: null };
      }
      case 'ArrowLeft': {
        if (!isCaretAtStart || chipKeys.length === 0) {
          return NOT_HANDLED;
        }

        return {
          isHandled: true,
          focusIndex: isShiftPressed
            ? extendChipSelection(-1)
            : moveChipSelection(-1),
        };
      }
      case 'ArrowRight': {
        if (selectionFocusIndex === null) {
          return NOT_HANDLED;
        }

        return {
          isHandled: true,
          focusIndex: isShiftPressed
            ? extendChipSelection(1)
            : moveChipSelection(1),
        };
      }
      case 'Escape': {
        if (!hasSelection) {
          return NOT_HANDLED;
        }

        clearChipSelection();
        return { isHandled: true, focusIndex: null };
      }
      default:
        return NOT_HANDLED;
    }
  };

  return {
    chipSelectionAnnouncement,
    selectedChipIndices,
    selectionFocusIndex,
    clearChipSelection,
    selectChipAtIndex,
    extendChipSelectionToIndex,
    toggleChipSelectionAtIndex,
    removeSelectedChips,
    moveChipSelection,
    extendChipSelection,
    handleChipSelectionKeyDown,
  };
};
