import { act, renderHook } from '@testing-library/react';

import { useChipSelection } from '@/ui/input/hooks/useChipSelection';
import { useChipSelectionKeyDown } from '@/ui/input/hooks/useChipSelectionKeyDown';
import { useChipSelectionNavigation } from '@/ui/input/hooks/useChipSelectionNavigation';
import { type ChipSelectionKeyDownResult } from '@/ui/input/types/ChipSelectionKeyDownResult';

const setup = (initialChipKeys: string[]) => {
  const onRemoveChipIndices = jest.fn();

  const view = renderHook(
    ({ chipKeys }: { chipKeys: string[] }) => {
      const chipSelection = useChipSelection({
        chipKeys,
        getChipLabel: (chipKey) => `Chip ${chipKey}`,
        onRemoveChipIndices,
      });
      const chipSelectionNavigation = useChipSelectionNavigation({
        chipKeys,
        selectionFocusIndex: chipSelection.selectionFocusIndex,
        selectionAnchorIndex: chipSelection.selectionAnchorIndex,
        selectChipRange: chipSelection.selectChipRange,
        clearChipSelection: chipSelection.clearChipSelection,
      });
      const { handleChipSelectionKeyDown } = useChipSelectionKeyDown({
        chipKeys,
        selectedChipIndices: chipSelection.selectedChipIndices,
        selectionFocusIndex: chipSelection.selectionFocusIndex,
        clearChipSelection: chipSelection.clearChipSelection,
        removeSelectedChips: chipSelection.removeSelectedChips,
        moveChipSelection: chipSelectionNavigation.moveChipSelection,
        extendChipSelection: chipSelectionNavigation.extendChipSelection,
      });

      return { ...chipSelection, handleChipSelectionKeyDown };
    },
    { initialProps: { chipKeys: initialChipKeys } },
  );

  const pressKey = (
    key: string,
    {
      isShiftPressed = false,
      isRepeat = false,
      isInputEmpty = true,
      isCaretAtStart = true,
    }: {
      isShiftPressed?: boolean;
      isRepeat?: boolean;
      isInputEmpty?: boolean;
      isCaretAtStart?: boolean;
    } = {},
  ) => {
    let result: ChipSelectionKeyDownResult = { isHandled: false };

    act(() => {
      result = view.result.current.handleChipSelectionKeyDown({
        key,
        isShiftPressed,
        isRepeat,
        isInputEmpty,
        isCaretAtStart,
      });
    });

    return result;
  };

  return { view, onRemoveChipIndices, pressKey };
};

describe('chip selection hooks', () => {
  it('should select the last chip on the first Backspace and remove it on the second', () => {
    const { view, onRemoveChipIndices, pressKey } = setup(['a', 'b']);

    expect(pressKey('Backspace')).toEqual({ isHandled: true, focusIndex: 1 });
    expect(view.result.current.selectedChipIndices).toEqual([1]);
    expect(onRemoveChipIndices).not.toHaveBeenCalled();

    pressKey('Backspace');

    expect(onRemoveChipIndices).toHaveBeenCalledWith([1]);
  });

  it('should announce selections and removals for screen readers', () => {
    const { view, pressKey } = setup(['a', 'b', 'c']);

    pressKey('Backspace');

    expect(view.result.current.chipSelectionAnnouncement).toBe(
      'Chip c selected. Press Backspace to remove.',
    );

    pressKey('ArrowLeft', { isShiftPressed: true });

    expect(view.result.current.chipSelectionAnnouncement).toBe(
      '2 recipients selected. Press Backspace to remove.',
    );

    pressKey('Backspace');

    expect(view.result.current.chipSelectionAnnouncement).toBe(
      '2 recipients removed. Chip a selected. Press Backspace to remove.',
    );

    pressKey('Escape');

    expect(view.result.current.chipSelectionAnnouncement).toBe('');
  });

  it('should ignore a held Backspace so it never reaches the chips', () => {
    const { view, onRemoveChipIndices, pressKey } = setup(['a', 'b']);

    expect(pressKey('Backspace', { isRepeat: true })).toEqual({
      isHandled: false,
    });
    expect(view.result.current.selectedChipIndices).toEqual([]);

    pressKey('Backspace');
    pressKey('Backspace', { isRepeat: true });
    pressKey('Delete', { isRepeat: true });

    expect(view.result.current.selectedChipIndices).toEqual([1]);
    expect(onRemoveChipIndices).not.toHaveBeenCalled();
  });

  it('should leave Backspace to the input while it has text', () => {
    const { view, pressKey } = setup(['a']);

    expect(pressKey('Backspace', { isInputEmpty: false })).toEqual({
      isHandled: false,
    });
    expect(view.result.current.selectedChipIndices).toEqual([]);
  });

  it('should remove a selected chip even when the input has text', () => {
    const { onRemoveChipIndices, pressKey } = setup(['a', 'b']);

    pressKey('ArrowLeft', { isInputEmpty: false });

    expect(pressKey('Backspace', { isInputEmpty: false })).toEqual({
      isHandled: true,
      focusIndex: null,
    });
    expect(onRemoveChipIndices).toHaveBeenCalledWith([1]);
  });

  it('should only walk into the chips when the caret is at the start', () => {
    const { view, pressKey } = setup(['a', 'b']);

    expect(pressKey('ArrowLeft', { isCaretAtStart: false })).toEqual({
      isHandled: false,
    });

    pressKey('ArrowLeft');
    pressKey('ArrowLeft');

    expect(view.result.current.selectedChipIndices).toEqual([0]);
  });

  it('should extend the selection with Shift and remove the range with Delete', () => {
    const { view, onRemoveChipIndices, pressKey } = setup(['a', 'b', 'c']);

    pressKey('ArrowLeft');
    pressKey('ArrowLeft', { isShiftPressed: true });

    expect(view.result.current.selectedChipIndices).toEqual([1, 2]);

    pressKey('Delete');

    expect(onRemoveChipIndices).toHaveBeenCalledWith([1, 2]);
  });

  it('should hand the caret back to the input when moving right past the last chip', () => {
    const { view, pressKey } = setup(['a']);

    expect(pressKey('ArrowRight')).toEqual({ isHandled: false });

    pressKey('ArrowLeft');
    pressKey('ArrowRight');

    expect(view.result.current.selectedChipIndices).toEqual([]);
  });

  it('should clear the selection on Escape and leave Escape alone otherwise', () => {
    const { view, pressKey } = setup(['a']);

    expect(pressKey('Escape')).toEqual({ isHandled: false });

    pressKey('Backspace');
    pressKey('Escape');

    expect(view.result.current.selectedChipIndices).toEqual([]);
  });
});
