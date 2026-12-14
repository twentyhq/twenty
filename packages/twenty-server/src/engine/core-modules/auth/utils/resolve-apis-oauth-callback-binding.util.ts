export type APIsOAuthCallbackBinding =
  | { type: 'bound' }
  | { type: 'redirect'; url: string }
  | { type: 'refused' };

export const resolveAPIsOAuthCallbackBinding = ({
  browserNonces,
  expectedBrowserNonce,
  requestHost,
  serverUrl,
  workspaceCallbackUrl,
}: {
  browserNonces: string[];
  expectedBrowserNonce: string;
  requestHost: string | undefined;
  serverUrl: string;
  workspaceCallbackUrl: URL;
}): APIsOAuthCallbackBinding => {
  if (browserNonces.includes(expectedBrowserNonce)) {
    return { type: 'bound' };
  }

  const serverHost = new URL(serverUrl).host;

  if (requestHost === serverHost && workspaceCallbackUrl.host !== serverHost) {
    return { type: 'redirect', url: workspaceCallbackUrl.toString() };
  }

  return { type: 'refused' };
};
