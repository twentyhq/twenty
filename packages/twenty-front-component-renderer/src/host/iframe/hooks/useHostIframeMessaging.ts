import { isArray, isFunction, isNonEmptyString } from '@sniptt/guards';
import { useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type IframeMessageRequest } from '@/types/IframeMessageRequest';
import { type IframeMessagingHostUpdate } from '@/types/IframeMessagingHostUpdate';
import { type RemoteElementCommand } from '@/types/RemoteElementCommand';

const readIframeOrigin = (src: unknown): string | null => {
  if (!isNonEmptyString(src)) {
    return null;
  }

  try {
    const { origin } = new URL(src);

    return origin === 'null' ? null : origin;
  } catch {
    return null;
  }
};

export const useHostIframeMessaging = ({
  iframeElement,
  src,
  isEnabled,
  messageCommands,
  onMessageUpdate,
}: {
  iframeElement: Element | null;
  src: unknown;
  isEnabled: boolean;
  messageCommands: unknown;
  onMessageUpdate: unknown;
}): void => {
  const lastSentSequenceRef = useRef(0);
  const iframeOrigin = isEnabled ? readIframeOrigin(src) : null;
  const iframeWindow =
    iframeElement instanceof HTMLIFrameElement
      ? iframeElement.contentWindow
      : null;

  useEffect(() => {
    if (
      !isDefined(iframeOrigin) ||
      !isDefined(iframeWindow) ||
      !isArray(messageCommands) ||
      !isFunction(onMessageUpdate)
    ) {
      return;
    }

    const commands = messageCommands as RemoteElementCommand<IframeMessageRequest>[];
    let lastSequence = lastSentSequenceRef.current;

    for (const { sequence, request } of commands) {
      if (sequence <= lastSequence) {
        continue;
      }

      lastSequence = sequence;

      if (request.targetOrigin !== iframeOrigin) {
        continue;
      }

      iframeWindow.postMessage(request.message, iframeOrigin);
    }

    if (lastSequence === lastSentSequenceRef.current) {
      return;
    }

    lastSentSequenceRef.current = lastSequence;

    const acknowledgement: IframeMessagingHostUpdate = {
      type: 'acknowledged',
      sequence: lastSequence,
    };

    onMessageUpdate(acknowledgement);
  }, [iframeOrigin, iframeWindow, messageCommands, onMessageUpdate]);

  useEffect(() => {
    if (
      !isDefined(iframeOrigin) ||
      !isDefined(iframeWindow) ||
      !isFunction(onMessageUpdate)
    ) {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeWindow || event.origin !== iframeOrigin) {
        return;
      }

      const hostUpdate: IframeMessagingHostUpdate = {
        type: 'message',
        data: event.data,
        origin: event.origin,
      };

      onMessageUpdate(hostUpdate);
    };

    window.addEventListener('message', handleMessage);

    return () => window.removeEventListener('message', handleMessage);
  }, [iframeOrigin, iframeWindow, onMessageUpdate]);
};
