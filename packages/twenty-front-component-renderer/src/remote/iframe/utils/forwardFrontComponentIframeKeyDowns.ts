import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';
import { isFrontComponentForwardedKeyDown } from '@/utils/isFrontComponentForwardedKeyDown';
import { isFrontComponentKeyDownConflictingWithKeyboard } from '@/utils/isFrontComponentKeyDownConflictingWithKeyboard';

const EDITABLE_ELEMENT_SELECTOR = 'select, :read-write';

// Listening on window lets the component's own handlers, document-level popovers included, claim a key first
export const forwardFrontComponentIframeKeyDowns = ({
  targetWindow,
  forwardKeyDown,
}: {
  targetWindow: Window;
  forwardKeyDown: (keyDown: FrontComponentForwardedKeyDown) => void;
}) => {
  targetWindow.addEventListener('keydown', (event) => {
    const keyDown: FrontComponentForwardedKeyDown = {
      key: event.key,
      code: event.code,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
    };

    if (
      event.defaultPrevented ||
      event.isComposing ||
      !isFrontComponentForwardedKeyDown(keyDown)
    ) {
      return;
    }

    const [focusedTarget] = event.composedPath();

    // The host cannot see the frame's focus, so keys that type a character stay with the field being typed in
    if (
      isFrontComponentKeyDownConflictingWithKeyboard(keyDown) &&
      focusedTarget instanceof Element &&
      focusedTarget.matches(EDITABLE_ELEMENT_SELECTOR)
    ) {
      return;
    }

    // Twenty's own hotkeys cancel the key; otherwise the browser also acts on it, as Ctrl+K focusing its search bar
    event.preventDefault();
    forwardKeyDown(keyDown);
  });
};
