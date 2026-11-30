import { z } from 'zod';

import { OAUTH_CLIENTS_STORAGE_KEY } from '../constants/OAUTH_CLIENTS_STORAGE_KEY';

const oauthClientCacheSchema = z.record(
  z.string(),
  z.object({ clientId: z.string().min(1), redirectUri: z.string() }),
);

type OAuthClientCache = z.infer<typeof oauthClientCacheSchema>;

const readOAuthClientCache = (): OAuthClientCache => {
  try {
    const rawValue = localStorage.getItem(OAUTH_CLIENTS_STORAGE_KEY);

    return oauthClientCacheSchema.parse(JSON.parse(rawValue ?? '{}'));
  } catch {
    return {};
  }
};

export const getCachedOAuthClientId = ({
  issuer,
  redirectUri,
}: {
  issuer: string;
  redirectUri: string;
}): string | undefined => {
  const cachedClient = readOAuthClientCache()[issuer];

  return cachedClient?.redirectUri === redirectUri
    ? cachedClient.clientId
    : undefined;
};

export const cacheOAuthClientId = ({
  issuer,
  redirectUri,
  clientId,
}: {
  issuer: string;
  redirectUri: string;
  clientId: string;
}) => {
  localStorage.setItem(
    OAUTH_CLIENTS_STORAGE_KEY,
    JSON.stringify({
      ...readOAuthClientCache(),
      [issuer]: { clientId, redirectUri },
    }),
  );
};

export const forgetOAuthClientId = (issuer: string) => {
  const { [issuer]: _forgottenClient, ...remainingClients } =
    readOAuthClientCache();

  localStorage.setItem(
    OAUTH_CLIENTS_STORAGE_KEY,
    JSON.stringify(remainingClients),
  );
};
