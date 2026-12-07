import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';

// The frame is untrusted, so it only reaches Escape and the command menu, never shortcuts that act on records
export const isFrontComponentForwardedKeyDown = ({
  key,
  altKey,
  ctrlKey,
  metaKey,
  shiftKey,
}: FrontComponentForwardedKeyDown): boolean =>
  key === 'Escape' ||
  ((key === 'k' || key === 'K') &&
    (ctrlKey || metaKey) &&
    !altKey &&
    !shiftKey);
