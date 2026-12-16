import { updateRemoteElementProperty } from '@remote-dom/core/elements';

import { IFRAME_MESSAGING_BRIDGE_PROPERTIES } from '@/constants/IframeMessagingBridgeProperties';
import { isElementNode } from '@/polyfills/dom/utils/isElementNode';
import { createRemoteElementCommandQueue } from '@/polyfills/utils/createRemoteElementCommandQueue';
import { type IframeMessageRequest } from '@/types/IframeMessageRequest';
import { type IframeMessagingHostUpdate } from '@/types/IframeMessagingHostUpdate';

type IframeContentWindow = {
  postMessage: (message: unknown, targetOrigin: string) => void;
};

// The host relays only to the iframe's own origin, and only once its media
// permission is granted, so app code can drive an embed like Allo's dialer.
export const installIframeMessagingPolyfill = ({
  iframeElementPrototype,
  messageTarget,
  createEvent,
}: {
  iframeElementPrototype: object;
  messageTarget: { dispatchEvent: (event: Event) => unknown };
  createEvent: (type: string) => Event;
}): void => {
  const commandQueue = createRemoteElementCommandQueue<IframeMessageRequest>({
    bridgeProperty: IFRAME_MESSAGING_BRIDGE_PROPERTIES.request,
  });
  const contentWindowByElement = new WeakMap<object, IframeContentWindow>();

  const readContentWindow = (element: object): IframeContentWindow => {
    const existingContentWindow = contentWindowByElement.get(element);

    if (existingContentWindow !== undefined) {
      return existingContentWindow;
    }

    const contentWindow: IframeContentWindow = {
      postMessage: (message, targetOrigin) =>
        commandQueue.enqueueCommand({
          element,
          request: { message, targetOrigin },
        }),
    };

    contentWindowByElement.set(element, contentWindow);

    if (isElementNode(element)) {
      updateRemoteElementProperty(
        element,
        IFRAME_MESSAGING_BRIDGE_PROPERTIES.update,
        (hostUpdate: IframeMessagingHostUpdate) => {
          if (hostUpdate.type === 'acknowledged') {
            commandQueue.acknowledgeCommands({
              element,
              acknowledgedCommandSequence: hostUpdate.sequence,
            });

            return;
          }

          // The worker window is remote-dom's polyfill, whose dispatch writes
          // `target` on the event, so a native MessageEvent can't go through it.
          const messageEvent = createEvent('message');

          Object.defineProperties(messageEvent, {
            data: { value: hostUpdate.data },
            origin: { value: hostUpdate.origin },
            source: { value: contentWindow },
            lastEventId: { value: '' },
            ports: { value: [] },
          });

          messageTarget.dispatchEvent(messageEvent);
        },
      );
    }

    return contentWindow;
  };

  const baseConnectedCallback = Reflect.get(
    iframeElementPrototype,
    'connectedCallback',
  );

  Object.defineProperty(iframeElementPrototype, 'connectedCallback', {
    value(this: object) {
      readContentWindow(this);

      if (typeof baseConnectedCallback === 'function') {
        baseConnectedCallback.call(this);
      }
    },
    configurable: true,
    writable: true,
  });

  Object.defineProperty(iframeElementPrototype, 'contentWindow', {
    get(this: object) {
      return readContentWindow(this);
    },
    configurable: true,
  });
};
