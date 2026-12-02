import { isNonEmptyString } from '@sniptt/guards';

import { cleanServerUrl } from 'src/utils/clean-server-url';

// A frontend served by this server calls the API on its own domain, so only then do workspace domains reach the API.
export const resolveLogicFunctionApiUrl = ({
  serverUrl,
  workspaceUrl,
  isFrontendServedByServer,
}: {
  serverUrl: string;
  workspaceUrl: string | undefined;
  isFrontendServedByServer: boolean;
}): string =>
  isFrontendServedByServer && isNonEmptyString(workspaceUrl)
    ? (cleanServerUrl(workspaceUrl) ?? serverUrl)
    : serverUrl;
