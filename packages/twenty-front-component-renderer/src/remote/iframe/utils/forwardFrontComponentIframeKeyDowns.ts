import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';
import { isFrontComponentForwardedKeyDown } from '@/utils/isFrontComponentForwardedKeyDown';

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

    forwardKeyDown(keyDown);
  });
};
