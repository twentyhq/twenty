import { App } from '@modelcontextprotocol/ext-apps';
import {
  type FrontComponentMcpAppBootConfig,
  type FrontComponentMcpAppSession,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FrontComponentMcpAppToolCallProgress } from '@/mcp-app/types/FrontComponentMcpAppToolCallProgress';
import { type FrontComponentMcpAppToolEvent } from '@/mcp-app/types/FrontComponentMcpAppToolEvent';
import { applyFrontComponentMcpAppDisplayMode } from '@/mcp-app/utils/applyFrontComponentMcpAppDisplayMode';
import { applyFrontComponentMcpAppHostStyles } from '@/mcp-app/utils/applyFrontComponentMcpAppHostStyles';
import { applyFrontComponentMcpAppToolEvent } from '@/mcp-app/utils/applyFrontComponentMcpAppToolEvent';
import { buildFrontComponentMcpAppExecutionContext } from '@/mcp-app/utils/buildFrontComponentMcpAppExecutionContext';
import { buildFrontComponentMcpAppHostCommunicationApi } from '@/mcp-app/utils/buildFrontComponentMcpAppHostCommunicationApi';
import { getFrontComponentMcpAppColorScheme } from '@/mcp-app/utils/getFrontComponentMcpAppColorScheme';
import { requestFrontComponentMcpAppSessionOrThrow } from '@/mcp-app/utils/requestFrontComponentMcpAppSessionOrThrow';
import { renderFrontComponentDraftReview } from '@/mcp-app/utils/renderFrontComponentDraftReview';
import { appendFrontComponentContainer } from '@/remote/document/utils/appendFrontComponentContainer';
import { applyFrontComponentDocumentColorScheme } from '@/remote/document/utils/applyFrontComponentDocumentColorScheme';
import { frontComponentHostCommunicationApi } from '@/remote/environment/states/frontComponentHostCommunicationApi';
import { setFrontComponentEnvironmentVariablesFromRenderContext } from '@/remote/environment/utils/setFrontComponentEnvironmentVariablesFromRenderContext';
import { setFrontComponentExecutionContext } from '@/remote/environment/utils/setFrontComponentExecutionContext';
import { type FrontComponentModule } from '@/types/FrontComponentModule';

// Renders exactly as Twenty's iframe does; only the host transport differs
export const bootFrontComponentMcpApp = async (
  bootConfig: FrontComponentMcpAppBootConfig,
): Promise<void> => {
  // Options replace the defaults wholesale, so autoResize must be restated
  const app = new App(
    { name: 'Twenty', version: '1.0.0' },
    {},
    { autoResize: true, strict: true },
  );

  if ('preview' in bootConfig) {
    let dispose: (() => void) | undefined;

    app.ontoolresult = (result) => {
      dispose?.();
      dispose = renderFrontComponentDraftReview({
        app,
        workspaceUrl: bootConfig.workspaceUrl,
        result,
      });
    };

    await app.connect();

    return;
  }

  let session: FrontComponentMcpAppSession | undefined;
  let toolCallProgress: FrontComponentMcpAppToolCallProgress = {
    status: 'input-streaming',
  };

  const publishExecutionContext = () => {
    if (!isDefined(session)) {
      return;
    }

    setFrontComponentExecutionContext(
      buildFrontComponentMcpAppExecutionContext({
        bootConfig,
        session,
        hostContext: app.getHostContext(),
        toolCallProgress,
      }),
    );
  };

  const syncHostContext = () => {
    const hostContext = app.getHostContext();

    applyFrontComponentDocumentColorScheme(
      getFrontComponentMcpAppColorScheme(hostContext),
    );
    applyFrontComponentMcpAppHostStyles(hostContext);
    applyFrontComponentMcpAppDisplayMode(hostContext);
    publishExecutionContext();
  };

  const applyToolEvent = (event: FrontComponentMcpAppToolEvent) => {
    toolCallProgress = applyFrontComponentMcpAppToolEvent({
      toolCallProgress,
      event,
    });
    publishExecutionContext();
  };

  const refreshSession = async (): Promise<FrontComponentMcpAppSession> => {
    session = await requestFrontComponentMcpAppSessionOrThrow({
      app,
      frontComponentId: bootConfig.frontComponentId,
    });

    setFrontComponentEnvironmentVariablesFromRenderContext({
      apiUrl: bootConfig.apiUrl,
      functionsBaseUrl: bootConfig.functionsBaseUrl,
      applicationAccessToken: session.applicationAccessToken,
      applicationVariables: session.applicationVariables,
    });
    publishExecutionContext();

    return session;
  };

  app.ontoolinputpartial = ({ arguments: toolArguments }) =>
    applyToolEvent({ type: 'input-partial', arguments: toolArguments });
  app.ontoolinput = ({ arguments: toolArguments }) =>
    applyToolEvent({ type: 'input', arguments: toolArguments });
  app.ontoolresult = (result) => applyToolEvent({ type: 'result', result });
  app.ontoolcancelled = ({ reason }) =>
    applyToolEvent({ type: 'cancelled', reason });
  app.onhostcontextchanged = syncHostContext;

  await app.connect();

  syncHostContext();

  Object.assign(
    frontComponentHostCommunicationApi,
    buildFrontComponentMcpAppHostCommunicationApi({
      app,
      workspaceUrl: bootConfig.workspaceUrl,
      requestAccessTokenRefresh: async () =>
        (await refreshSession()).applicationAccessToken,
    }),
  );

  const { frontComponentUrl } = await refreshSession();

  // The component and its SDK client read process.env as they evaluate, so they load once the session set it.
  // MCP App hosts refuse blob: scripts, so the server rewrites the component's imports to its own URLs.
  const componentModule: FrontComponentModule = await import(
    /* @vite-ignore */ frontComponentUrl
  );

  await componentModule.default(appendFrontComponentContainer());
};
