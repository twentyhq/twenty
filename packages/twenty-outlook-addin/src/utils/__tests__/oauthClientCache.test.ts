import { beforeEach, describe, expect, it } from 'vitest';

import { OAUTH_CLIENTS_STORAGE_KEY } from '../../constants/OAUTH_CLIENTS_STORAGE_KEY';
import {
  cacheOAuthClientId,
  getCachedOAuthClientId,
} from '../oauthClientCache';

const redirectUri = 'https://localhost:3030/auth-callback.html';

describe('oauthClientCache', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('keeps valid workspaces when another entry is malformed', () => {
    localStorage.setItem(
      OAUTH_CLIENTS_STORAGE_KEY,
      JSON.stringify({
        'https://acme.twenty.com': { clientId: 'acme-client', redirectUri },
        'https://broken.twenty.com': { clientId: 42 },
      }),
    );

    cacheOAuthClientId({
      issuer: 'https://navy.twenty.com',
      redirectUri,
      clientId: 'navy-client',
    });

    expect(
      getCachedOAuthClientId({
        issuer: 'https://acme.twenty.com',
        redirectUri,
      }),
    ).toBe('acme-client');
    expect(
      getCachedOAuthClientId({
        issuer: 'https://navy.twenty.com',
        redirectUri,
      }),
    ).toBe('navy-client');
  });
});
