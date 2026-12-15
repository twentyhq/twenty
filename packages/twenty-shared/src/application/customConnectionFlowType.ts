export type AuthorizeConnectionPayload = {
  connectionProviderId: string;
  connectionProviderName: string;
  callbackUrl: string;
  // Only set on Reconnect; older servers never send it
  reconnectingConnection?: {
    id: string;
    externalAccountId: string | null;
  };
};

export type AuthorizeConnectionResult = {
  authorizationUrl: string;
};

export type ConnectionCallbackPayload = {
  connectionProviderId: string;
  connectionProviderName: string;
  httpMethod: 'GET' | 'POST';
  queryStringParameters: Record<string, string | undefined>;
  headers: Record<string, string | undefined>;
  body: object | null;
  rawBody: string | null;
};

export type ConnectedAccountFromCallback = {
  externalAccountId: string;
  handle?: string;
  // Display name given to the connected account when it is created.
  name?: string;
  accessToken?: string;
};

export type ConnectionCallbackResult = ConnectedAccountFromCallback | null;
