import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';
import { isFrontComponentKeyDownConflictingWithKeyboard } from '@/utils/isFrontComponentKeyDownConflictingWithKeyboard';

const FORWARDED_MODIFIER_LETTERS = ['j', 'k'];

// The frame is untrusted, so it only reaches shortcuts that open Twenty's panels, never ones that act on records
export const isFrontComponentForwardedKeyDown = (
  keyDown: FrontComponentForwardedKeyDown,
): boolean => {
  const { key, altKey, ctrlKey, metaKey, shiftKey } = keyDown;

  if (
    key === 'Escape' ||
    isFrontComponentKeyDownConflictingWithKeyboard(keyDown)
  ) {
    return true;
  }

  if (altKey) {
    return false;
  }

  if (FORWARDED_MODIFIER_LETTERS.includes(key.toLowerCase())) {
    return (ctrlKey || metaKey) && !shiftKey;
  }

  // Most layouts need Shift to type '?'
  return key === '?' && metaKey && !ctrlKey;
};
