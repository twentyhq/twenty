import { ThreadMessagePort } from '@quilted/threads';

import { FRONT_COMPONENT_HOST_COMMUNICATION_API_NOOP } from '@/host/thread/constants/FrontComponentHostCommunicationApiNoop';
import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';
import { type FrontComponentIframeExports } from '@/types/FrontComponentIframeExports';
import { type FrontComponentIframeHostThreadExports } from '@/types/FrontComponentIframeHostThreadExports';
import { type FrontComponentIframeThread } from '@/types/FrontComponentIframeThread';
import { type HostFetchFunction } from '@/types/HostFetchFunction';
import { createClonableErrorThreadSerialization } from '@/utils/clonable-error/createClonableErrorThreadSerialization';

export const createFrontComponentIframeHostThread = ({
  hostMessagePort,
  hostFetch,
  resizeIframe,
  forwardKeyDown,
}: {
  hostMessagePort: MessagePort;
  hostFetch: HostFetchFunction;
  resizeIframe: (contentHeight: number) => void;
  forwardKeyDown: (keyDown: FrontComponentForwardedKeyDown) => void;
}): FrontComponentIframeThread => {
  const thread = new ThreadMessagePort<
    FrontComponentIframeExports,
    FrontComponentIframeHostThreadExports
  >(hostMessagePort, {
    exports: {
      ...FRONT_COMPONENT_HOST_COMMUNICATION_API_NOOP,
      hostFetch,
      resizeIframe: async (contentHeight) => resizeIframe(contentHeight),
      forwardKeyDown: async (keyDown) => forwardKeyDown(keyDown),
    },
    serialization: createClonableErrorThreadSerialization(),
  });

  hostMessagePort.start();

  return thread;
};
