import { App } from '@modelcontextprotocol/ext-apps';
import {
  type FrontComponentMcpAppBootConfig,
  type FrontComponentMcpAppSession,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FrontComponentMcpAppToolCallProgress } from '@/mcp-app/types/FrontComponentMcpAppToolCallProgress';
import { type FrontComponentMcpAppToolEvent } from '@/mcp-app/types/FrontComponentMcpAppToolEvent';
import { type RenderFrontComponentFunction } from '@/mcp-app/types/RenderFrontComponentFunction';
import { applyFrontComponentMcpAppColorScheme } from '@/mcp-app/utils/applyFrontComponentMcpAppColorScheme';
import { applyFrontComponentMcpAppToolEvent } from '@/mcp-app/utils/applyFrontComponentMcpAppToolEvent';
import { buildFrontComponentMcpAppExecutionContext } from '@/mcp-app/utils/buildFrontComponentMcpAppExecutionContext';
import { buildFrontComponentMcpAppHostCommunicationApi } from '@/mcp-app/utils/buildFrontComponentMcpAppHostCommunicationApi';
import { getFrontComponentMcpAppColorScheme } from '@/mcp-app/utils/getFrontComponentMcpAppColorScheme';
import { requestFrontComponentMcpAppSession } from '@/mcp-app/utils/requestFrontComponentMcpAppSession';
import { frontComponentHostCommunicationApi } from '@/remote/environment/states/frontComponentHostCommunicationApi';
import { setFrontComponentEnvironmentVariables } from '@/remote/environment/utils/setFrontComponentEnvironmentVariables';
import { setFrontComponentExecutionContext } from '@/remote/environment/utils/setFrontComponentExecutionContext';

// The MCP App iframe is the sandbox, so the component renders on its real DOM instead of in a worker
export const bootFrontComponentMcpApp = async ({
  bootConfig,
  renderFrontComponent,
}: {
  bootConfig: FrontComponentMcpAppBootConfig;
  renderFrontComponent: RenderFrontComponentFunction;
}): Promise<void> => {
  // Options replace the defaults wholesale, so autoResize must be restated
  const app = new App(
    { name: 'Twenty', version: '1.0.0' },
    {},
    { autoResize: true, strict: true },
  );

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
    applyFrontComponentMcpAppColorScheme(
      getFrontComponentMcpAppColorScheme(app.getHostContext()),
    );
    publishExecutionContext();
  };

  const applyToolEvent = (event: FrontComponentMcpAppToolEvent) => {
    toolCallProgress = applyFrontComponentMcpAppToolEvent(
      toolCallProgress,
      event,
    );
    publishExecutionContext();
  };

  const refreshSession = async (): Promise<FrontComponentMcpAppSession> => {
    session = await requestFrontComponentMcpAppSession({
      app,
      frontComponentId: bootConfig.frontComponentId,
    });

    setFrontComponentEnvironmentVariables({
      TWENTY_API_URL: bootConfig.apiUrl,
      ...(isDefined(bootConfig.functionsBaseUrl)
        ? { TWENTY_FUNCTIONS_URL: bootConfig.functionsBaseUrl }
        : {}),
      TWENTY_APP_ACCESS_TOKEN: session.applicationAccessToken,
      applicationVariables: JSON.stringify(session.applicationVariables),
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

  await refreshSession();

  const container = document.createElement('div');

  document.body.append(container);

  await renderFrontComponent(container);
};
