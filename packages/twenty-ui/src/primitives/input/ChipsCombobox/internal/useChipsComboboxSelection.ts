import { useControlled } from '@base-ui/utils/useControlled';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { buildChipsComboboxRange } from './buildChipsComboboxRange';
import { type ChipsComboboxKeyDownResult } from './ChipsComboboxKeyDownResult';
import { type ChipsComboboxSelection } from '../types/ChipsComboboxSelection';
import { getToggledChipsComboboxSelection } from './getToggledChipsComboboxSelection';

type UseChipsComboboxSelectionArgs = {
  chipKeys: string[];
  onRemoveChips?: (chipKeys: string[]) => void;
  controlledSelection?: ChipsComboboxSelection | null;
  onSelectionChange?: (selection: ChipsComboboxSelection | null) => void;
  getSelectionAnnouncement?: (selectedChipKeys: string[]) => string;
  getRemovalAnnouncement?: (removedChipKeys: string[]) => string;
};

type ChipsComboboxKeyDownArgs = {
  key: string;
  isShiftPressed: boolean;
  isRepeat: boolean;
  isInputEmpty: boolean;
  isCaretAtStart: boolean;
};

const NOT_HANDLED: ChipsComboboxKeyDownResult = { isHandled: false };

export const useChipsComboboxSelection = ({
  chipKeys,
  onRemoveChips,
  controlledSelection,
  onSelectionChange,
  getSelectionAnnouncement,
  getRemovalAnnouncement,
}: UseChipsComboboxSelectionArgs) => {
  const [selection, setSelectionState] =
    useControlled<ChipsComboboxSelection | null>({
      controlled: controlledSelection,
      default: null,
      name: doNotTranslate('ChipsCombobox'),
      state: 'selection',
    });

  const setSelection = (nextSelection: ChipsComboboxSelection | null) => {
    setSelectionState(nextSelection);
    onSelectionChange?.(nextSelection);
  };
  const [announcement, setAnnouncement] = useState('');

  const selectedChipKeys = isDefined(selection)
    ? chipKeys.filter((chipKey) => selection.keys.includes(chipKey))
    : [];

  const findChipIndex = (chipKey: string | undefined) => {
    const chipIndex = isDefined(chipKey) ? chipKeys.indexOf(chipKey) : -1;

    return chipIndex === -1 ? null : chipIndex;
  };

  const focusIndex = findChipIndex(selection?.focusKey);
  const anchorIndex = findChipIndex(selection?.anchorKey);

  const describeSelection = (nextSelection: ChipsComboboxSelection | null) =>
    isDefined(nextSelection)
      ? (getSelectionAnnouncement?.(nextSelection.keys) ?? '')
      : '';

  const updateSelection = (nextSelection: ChipsComboboxSelection | null) => {
    setSelection(nextSelection);
    setAnnouncement(describeSelection(nextSelection));
  };

  const selectChipAtIndex = (chipIndex: number) => {
    updateSelection(
      buildChipsComboboxRange({
        chipKeys,
        anchorIndex: chipIndex,
        focusIndex: chipIndex,
      }),
    );
  };

  const clearChipSelection = () => {
    updateSelection(null);
  };

  const selectChip = (chipKey: string) => {
    const chipIndex = findChipIndex(chipKey);

    if (isDefined(chipIndex)) {
      selectChipAtIndex(chipIndex);
    }
  };

  const extendChipSelectionTo = (chipKey: string) => {
    const chipIndex = findChipIndex(chipKey);

    if (isDefined(chipIndex)) {
      updateSelection(
        buildChipsComboboxRange({
          chipKeys,
          anchorIndex: anchorIndex ?? chipIndex,
          focusIndex: chipIndex,
        }),
      );
    }
  };

  const toggleChipSelection = (chipKey: string) => {
    if (isDefined(findChipIndex(chipKey))) {
      updateSelection(getToggledChipsComboboxSelection({ selection, chipKey }));
    }
  };

  const removeChips = (removedChipKeys: string[]) => {
    onRemoveChips?.(removedChipKeys);
    setSelection(null);
    setAnnouncement(getRemovalAnnouncement?.(removedChipKeys) ?? '');
  };

  const removeSelectedChips = () => {
    const firstSelectedIndex = findChipIndex(selectedChipKeys[0]);

    if (!isDefined(firstSelectedIndex)) {
      return;
    }

    onRemoveChips?.(selectedChipKeys);

    const nextSelection = buildChipsComboboxRange({
      chipKeys,
      anchorIndex: firstSelectedIndex - 1,
      focusIndex: firstSelectedIndex - 1,
    });

    setSelection(nextSelection);
    setAnnouncement(
      [
        getRemovalAnnouncement?.(selectedChipKeys),
        describeSelection(nextSelection),
      ]
        .filter(isNonEmptyString)
        .join(' '),
    );
  };

  const moveSelection = (direction: -1 | 1): string | null => {
    const lastIndex = chipKeys.length - 1;

    if (!isDefined(focusIndex)) {
      if (direction === 1 || lastIndex < 0) {
        return null;
      }

      selectChipAtIndex(lastIndex);
      return chipKeys[lastIndex] ?? null;
    }

    const nextIndex = focusIndex + direction;

    if (nextIndex > lastIndex) {
      clearChipSelection();
      return null;
    }

    const boundedIndex = Math.max(nextIndex, 0);

    selectChipAtIndex(boundedIndex);
    return chipKeys[boundedIndex] ?? null;
  };

  const extendSelection = (direction: -1 | 1): string | null => {
    if (!isDefined(focusIndex) || !isDefined(anchorIndex)) {
      return moveSelection(direction);
    }

    const nextFocusIndex = Math.min(
      Math.max(focusIndex + direction, 0),
      chipKeys.length - 1,
    );

    updateSelection(
      buildChipsComboboxRange({
        chipKeys,
        anchorIndex,
        focusIndex: nextFocusIndex,
      }),
    );
    return chipKeys[nextFocusIndex] ?? null;
  };

  const handleKeyDown = ({
    key,
    isShiftPressed,
    isRepeat,
    isInputEmpty,
    isCaretAtStart,
  }: ChipsComboboxKeyDownArgs): ChipsComboboxKeyDownResult => {
    const hasSelection = selectedChipKeys.length > 0;
    const isDeletionKey = key === 'Backspace' || key === 'Delete';

    if (isDeletionKey && isRepeat) {
      return NOT_HANDLED;
    }

    switch (key) {
      case 'Backspace': {
        if (hasSelection) {
          removeSelectedChips();
          return { isHandled: true, focusChipKey: null };
        }

        if (!isInputEmpty) {
          return NOT_HANDLED;
        }

        return { isHandled: true, focusChipKey: moveSelection(-1) };
      }
      case 'Delete': {
        if (!hasSelection) {
          return NOT_HANDLED;
        }

        removeSelectedChips();
        return { isHandled: true, focusChipKey: null };
      }
      case 'ArrowLeft': {
        if (chipKeys.length === 0 || (!hasSelection && !isCaretAtStart)) {
          return NOT_HANDLED;
        }

        return {
          isHandled: true,
          focusChipKey: isShiftPressed
            ? extendSelection(-1)
            : moveSelection(-1),
        };
      }
      case 'ArrowRight': {
        if (!isDefined(focusIndex)) {
          return NOT_HANDLED;
        }

        return {
          isHandled: true,
          focusChipKey: isShiftPressed ? extendSelection(1) : moveSelection(1),
        };
      }
      case 'Escape': {
        if (!hasSelection) {
          return NOT_HANDLED;
        }

        clearChipSelection();
        return { isHandled: true, focusChipKey: null };
      }
      default:
        return NOT_HANDLED;
    }
  };

  return {
    announcement,
    selectedChipKeys,
    selectChip,
    toggleChipSelection,
    extendChipSelectionTo,
    clearChipSelection,
    removeChips,
    handleKeyDown,
  };
};
