import { ThreadMessagePort } from '@quilted/threads';
import { CustomError, isDefined } from 'twenty-shared/utils';

import { frontComponentStorageBridges } from '@/polyfills/storage/states/frontComponentStorageBridges';
import { applyFrontComponentDocumentColorScheme } from '@/remote/document/utils/applyFrontComponentDocumentColorScheme';
import { observeFrontComponentDocumentHeight } from '@/remote/document/utils/observeFrontComponentDocumentHeight';
import { frontComponentHostCommunicationApi } from '@/remote/environment/states/frontComponentHostCommunicationApi';
import { setFrontComponentExecutionContext } from '@/remote/environment/utils/setFrontComponentExecutionContext';
import { installFrontComponentIframeClipboard } from '@/remote/iframe/utils/installFrontComponentIframeClipboard';
import { installFrontComponentIframeStorage } from '@/remote/iframe/utils/installFrontComponentIframeStorage';
import { postFrontComponentIframeMessage } from '@/remote/iframe/utils/postFrontComponentIframeMessage';
import { renderFrontComponentInIframe } from '@/remote/iframe/utils/renderFrontComponentInIframe';
import { FRONT_COMPONENT_SANDBOX_MESSAGE_TYPE } from '@/remote/sandbox/constants/FrontComponentSandboxMessageType';
import { createSandboxErrorMessageFromWorkerErrorEvent } from '@/remote/sandbox/utils/createSandboxErrorMessageFromWorkerErrorEvent';
import { parseFrontComponentSandboxMessage } from '@/remote/sandbox/utils/parseFrontComponentSandboxMessage';
import { buildFrontComponentHostCommunicationApiFromThreadImports } from '@/remote/thread/utils/buildFrontComponentHostCommunicationApiFromThreadImports';
import { handleCommandConfirmationModalResult } from '@/remote/thread/utils/handleCommandConfirmationModalResult';
import { type FrontComponentIframeExports } from '@/types/FrontComponentIframeExports';
import { type FrontComponentIframeHostThread } from '@/types/FrontComponentIframeHostThread';
import { FRONT_COMPONENT_IFRAME_RESIZE_FAILURE_WARNING } from '@/remote/iframe/constants/FrontComponentIframeResizeFailureWarning';
import { type FrontComponentIframeHostThreadExports } from '@/types/FrontComponentIframeHostThreadExports';
import { createClonableErrorThreadSerialization } from '@/utils/clonable-error/createClonableErrorThreadSerialization';

// The frame is the sandbox, so the component renders on its real DOM and only reaches Twenty through the thread
let hostThread: FrontComponentIframeHostThread | null = null;

const getHostThreadOrThrow = (): FrontComponentIframeHostThread => {
  if (!isDefined(hostThread)) {
    throw new CustomError(
      'The front component iframe is not connected to its host',
      'FRONT_COMPONENT_IFRAME_HOST_UNAVAILABLE',
    );
  }

  return hostThread;
};

installFrontComponentIframeStorage(window);
installFrontComponentIframeClipboard({
  targetNavigator: navigator,
  copyToClipboard: (text) =>
    getHostThreadOrThrow().imports.copyToClipboard(text),
});

window.addEventListener('error', (errorEvent) => {
  postFrontComponentIframeMessage(
    createSandboxErrorMessageFromWorkerErrorEvent(errorEvent),
  );
});

const iframeExports: FrontComponentIframeExports = {
  render: async (renderContext) => {
    const { imports } = getHostThreadOrThrow();

    await renderFrontComponentInIframe({
      renderContext,
      hostFetch: imports.hostFetch,
    });

    observeFrontComponentDocumentHeight((height) => {
      imports.resizeIframe(height).catch(() => {
        console.warn(FRONT_COMPONENT_IFRAME_RESIZE_FAILURE_WARNING);
      });
    });
  },
  initializeHostCommunicationApi: async () => {
    Object.assign(
      frontComponentHostCommunicationApi,
      buildFrontComponentHostCommunicationApiFromThreadImports(
        getHostThreadOrThrow().imports,
      ),
    );

    for (const storageBridge of Object.values(frontComponentStorageBridges)) {
      storageBridge.connectHostCommunicationApi(
        frontComponentHostCommunicationApi,
      );
    }
  },
  updateContext: async (context) => {
    setFrontComponentExecutionContext(context);
    applyFrontComponentDocumentColorScheme(context.colorScheme);
  },
  onConfirmationModalResult: handleCommandConfirmationModalResult,
};

window.addEventListener('message', (event) => {
  const [hostPort] = event.ports;

  if (
    isDefined(hostThread) ||
    event.source !== window.parent ||
    parseFrontComponentSandboxMessage(event.data)?.type !==
      FRONT_COMPONENT_SANDBOX_MESSAGE_TYPE.INIT ||
    !isDefined(hostPort)
  ) {
    return;
  }

  hostThread = new ThreadMessagePort<
    FrontComponentIframeHostThreadExports,
    FrontComponentIframeExports
  >(hostPort, {
    exports: iframeExports,
    serialization: createClonableErrorThreadSerialization(),
  });

  hostPort.start();
});

postFrontComponentIframeMessage({
  type: FRONT_COMPONENT_SANDBOX_MESSAGE_TYPE.READY,
});
