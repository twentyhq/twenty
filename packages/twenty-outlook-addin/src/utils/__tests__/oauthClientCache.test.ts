import { beforeEach, describe, expect, it } from 'vitest';

import { OAUTH_CLIENTS_STORAGE_KEY } from '../../constants/OAUTH_CLIENTS_STORAGE_KEY';
import {
  cacheOAuthClientId,
  getCachedOAuthClientId,
} from '../oauthClientCache';
import { writeEncryptedItem } from '../storage/encryptedStorage';

const redirectUri = 'https://localhost:3030/auth-callback.html';

describe('oauthClientCache', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('keeps valid workspaces when another entry is malformed', async () => {
    await writeEncryptedItem({
      storageKey: OAUTH_CLIENTS_STORAGE_KEY,
      value: {
        'https://acme.twenty.com': { clientId: 'acme-client', redirectUri },
        'https://broken.twenty.com': { clientId: 42 },
      },
    });

    await cacheOAuthClientId({
      issuer: 'https://navy.twenty.com',
      redirectUri,
      clientId: 'navy-client',
    });

    await expect(
      getCachedOAuthClientId({
        issuer: 'https://acme.twenty.com',
        redirectUri,
      }),
    ).resolves.toBe('acme-client');
    await expect(
      getCachedOAuthClientId({
        issuer: 'https://navy.twenty.com',
        redirectUri,
      }),
    ).resolves.toBe('navy-client');
  });
});
