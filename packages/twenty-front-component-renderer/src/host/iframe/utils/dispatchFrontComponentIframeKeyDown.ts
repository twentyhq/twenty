import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';

// Twenty's hotkeys listen on its document; the keyup clears the pressed-key state they track
export const dispatchFrontComponentIframeKeyDown = ({
  iframe,
  keyDown: { key, code, altKey, ctrlKey, metaKey, shiftKey },
}: {
  iframe: HTMLIFrameElement;
  keyDown: FrontComponentForwardedKeyDown;
}) => {
  for (const type of ['keydown', 'keyup']) {
    iframe.dispatchEvent(
      new KeyboardEvent(type, {
        key,
        code,
        altKey,
        ctrlKey,
        metaKey,
        shiftKey,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
};
