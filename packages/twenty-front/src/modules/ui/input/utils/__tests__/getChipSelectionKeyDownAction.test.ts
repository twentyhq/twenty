import { getChipSelectionKeyDownAction } from '@/ui/input/utils/getChipSelectionKeyDownAction';

const BASE_ARGS = {
  isShiftPressed: false,
  isRepeat: false,
  isInputEmpty: true,
  isCaretAtStart: true,
  hasChips: true,
  hasSelection: false,
  hasSelectionFocus: false,
};

describe('getChipSelectionKeyDownAction', () => {
  it.each([
    ['Backspace', {}, 'move-left'],
    ['Backspace', { isInputEmpty: false }, null],
    ['Backspace', { isRepeat: true }, null],
    ['Backspace', { hasSelection: true, isInputEmpty: false }, 'remove'],
    ['Delete', {}, null],
    ['Delete', { hasSelection: true }, 'remove'],
    ['Delete', { hasSelection: true, isRepeat: true }, null],
    ['ArrowLeft', {}, 'move-left'],
    ['ArrowLeft', { isShiftPressed: true }, 'extend-left'],
    ['ArrowLeft', { isCaretAtStart: false }, null],
    ['ArrowLeft', { hasChips: false }, null],
    ['ArrowRight', {}, null],
    ['ArrowRight', { hasSelectionFocus: true }, 'move-right'],
    [
      'ArrowRight',
      { hasSelectionFocus: true, isShiftPressed: true },
      'extend-right',
    ],
    ['Escape', {}, null],
    ['Escape', { hasSelection: true }, 'clear'],
    ['a', { hasSelection: true }, null],
  ])('should map %s with %o to %s', (key, overrides, expectedAction) => {
    expect(
      getChipSelectionKeyDownAction({ ...BASE_ARGS, ...overrides, key }),
    ).toBe(expectedAction);
  });
});
