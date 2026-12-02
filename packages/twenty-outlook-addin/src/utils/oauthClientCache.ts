import { isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { OAUTH_CLIENTS_STORAGE_KEY } from '../constants/OAUTH_CLIENTS_STORAGE_KEY';
import {
  readEncryptedItem,
  writeEncryptedItem,
} from './storage/encryptedStorage';
import { withStorageLock } from './storage/withStorageLock';

const cachedClientSchema = z.object({
  clientId: z.string().min(1),
  redirectUri: z.string(),
});

type OAuthClientCache = Record<string, z.infer<typeof cachedClientSchema>>;

// Entries are checked one by one so a malformed entry cannot erase the other workspaces' clients
const readOAuthClientCache = async (): Promise<OAuthClientCache> => {
  const storedValue = await readEncryptedItem(OAUTH_CLIENTS_STORAGE_KEY);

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

export const getCachedOAuthClientId = async ({
  issuer,
  redirectUri,
}: {
  issuer: string;
  redirectUri: string;
}): Promise<string | undefined> => {
  const cachedClient = (await readOAuthClientCache())[issuer];

  return cachedClient?.redirectUri === redirectUri
    ? cachedClient.clientId
    : undefined;
};

export const cacheOAuthClientId = async ({
  issuer,
  redirectUri,
  clientId,
}: {
  issuer: string;
  redirectUri: string;
  clientId: string;
}) => {
  await withStorageLock({
    storageKey: OAUTH_CLIENTS_STORAGE_KEY,
    update: async () =>
      writeEncryptedItem({
        storageKey: OAUTH_CLIENTS_STORAGE_KEY,
        value: {
          ...(await readOAuthClientCache()),
          [issuer]: { clientId, redirectUri },
        },
      }),
  });
};

export const forgetOAuthClientId = (issuer: string) =>
  withStorageLock({
    storageKey: OAUTH_CLIENTS_STORAGE_KEY,
    update: async () => {
      const { [issuer]: _forgottenClient, ...remainingClients } =
        await readOAuthClientCache();

      await writeEncryptedItem({
        storageKey: OAUTH_CLIENTS_STORAGE_KEY,
        value: remainingClients,
      });
    },
  });
