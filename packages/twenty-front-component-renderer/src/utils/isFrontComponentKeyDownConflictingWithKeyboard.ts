import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';

const KEYS_CONFLICTING_WITH_KEYBOARD = ['/', '@'];

// Twenty matches '/' and '@' whatever the modifiers, as layouts type them with Shift or AltGr
export const isFrontComponentKeyDownConflictingWithKeyboard = ({
  key,
  altKey,
  ctrlKey,
  metaKey,
  shiftKey,
}: FrontComponentForwardedKeyDown): boolean =>
  KEYS_CONFLICTING_WITH_KEYBOARD.includes(key) ||
  (key === '?' && shiftKey && !altKey && !ctrlKey && !metaKey);
