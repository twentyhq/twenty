import { ThreadMessagePort } from '@quilted/threads';
import { CustomError, isDefined } from 'twenty-shared/utils';

import { frontComponentStorageBridges } from '@/polyfills/storage/states/frontComponentStorageBridges';
import { applyFrontComponentDocumentColorScheme } from '@/remote/document/utils/applyFrontComponentDocumentColorScheme';
import { observeFrontComponentDocumentHeight } from '@/remote/document/utils/observeFrontComponentDocumentHeight';
import { frontComponentHostCommunicationApi } from '@/remote/environment/states/frontComponentHostCommunicationApi';
import { getFrontComponentColorScheme } from '@/remote/environment/utils/getFrontComponentColorScheme';
import { setFrontComponentExecutionContext } from '@/remote/environment/utils/setFrontComponentExecutionContext';
import { subscribeToFrontComponentExecutionContextUpdates } from '@/remote/environment/utils/subscribeToFrontComponentExecutionContextUpdates';
import { forwardFrontComponentIframeKeyDowns } from '@/remote/iframe/utils/forwardFrontComponentIframeKeyDowns';
import { installFrontComponentIframeClipboard } from '@/remote/iframe/utils/installFrontComponentIframeClipboard';
import { installFrontComponentIframeStorage } from '@/remote/iframe/utils/installFrontComponentIframeStorage';
import { renderFrontComponentInIframe } from '@/remote/iframe/utils/renderFrontComponentInIframe';
import { FRONT_COMPONENT_SANDBOX_MESSAGE_TYPE } from '@/remote/sandbox/constants/FrontComponentSandboxMessageType';
import { createSandboxErrorMessageFromWorkerErrorEvent } from '@/remote/sandbox/utils/createSandboxErrorMessageFromWorkerErrorEvent';
import { parseFrontComponentSandboxMessage } from '@/remote/sandbox/utils/parseFrontComponentSandboxMessage';
import { postSandboxMessageToHostWindow } from '@/remote/sandbox/utils/postSandboxMessageToHostWindow';
import { buildFrontComponentHostCommunicationApiFromThreadImports } from '@/remote/thread/utils/buildFrontComponentHostCommunicationApiFromThreadImports';
import { handleCommandConfirmationModalResult } from '@/remote/thread/utils/handleCommandConfirmationModalResult';
import { type FrontComponentIframeExports } from '@/types/FrontComponentIframeExports';
import { type FrontComponentIframeHostThread } from '@/types/FrontComponentIframeHostThread';
import { FRONT_COMPONENT_IFRAME_RESIZE_FAILURE_WARNING } from '@/remote/iframe/constants/FrontComponentIframeResizeFailureWarning';
import { type FrontComponentIframeHostThreadExports } from '@/types/FrontComponentIframeHostThreadExports';
import { createClonableErrorThreadSerialization } from '@/utils/clonable-error/createClonableErrorThreadSerialization';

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
subscribeToFrontComponentExecutionContextUpdates(() =>
  applyFrontComponentDocumentColorScheme(getFrontComponentColorScheme()),
);
installFrontComponentIframeClipboard({
  targetNavigator: navigator,
  copyToClipboard: (text) =>
    getHostThreadOrThrow().imports.copyToClipboard(text),
});
forwardFrontComponentIframeKeyDowns({
  targetWindow: window,
  // Before the host connects nothing is rendered, and throwing here would surface as a sandbox error
  forwardKeyDown: (keyDown) => {
    hostThread?.imports.forwardKeyDown(keyDown);
  },
});

window.addEventListener('error', (errorEvent) => {
  postSandboxMessageToHostWindow(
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

postSandboxMessageToHostWindow({
  type: FRONT_COMPONENT_SANDBOX_MESSAGE_TYPE.READY,
});
