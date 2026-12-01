import { isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { OAUTH_CLIENTS_STORAGE_KEY } from '../constants/OAUTH_CLIENTS_STORAGE_KEY';

const cachedClientSchema = z.object({
  clientId: z.string().min(1),
  redirectUri: z.string(),
});

type OAuthClientCache = Record<string, z.infer<typeof cachedClientSchema>>;

// Entries are checked one by one so a malformed entry cannot erase the other workspaces' clients
const readOAuthClientCache = (): OAuthClientCache => {
  let storedValue: unknown;

  try {
    storedValue = JSON.parse(
      localStorage.getItem(OAUTH_CLIENTS_STORAGE_KEY) ?? '{}',
    );
  } catch {
    return {};
  }

  if (!isPlainObject(storedValue)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(storedValue).flatMap(([issuer, cachedClient]) => {
      const parsedClient = cachedClientSchema.safeParse(cachedClient);

      return parsedClient.success ? [[issuer, parsedClient.data]] : [];
    }),
  );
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
