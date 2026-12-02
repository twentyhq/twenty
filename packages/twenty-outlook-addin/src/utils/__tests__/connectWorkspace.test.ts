import { afterEach, describe, expect, it, vi } from 'vitest';

import { connectWorkspace } from '../connectWorkspace';
import {
  cacheOAuthClientId,
  getCachedOAuthClientId,
} from '../oauthClientCache';

const dialog = vi.hoisted(() => ({ open: vi.fn() }));

vi.mock('../openAuthorizationDialog', () => ({
  openAuthorizationDialog: dialog.open,
}));

const issuer = 'https://acme.twenty.com';
const redirectUri = `${window.location.origin}/auth-callback.html`;

describe('connectWorkspace', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('forgets a cached registration when sign-in does not complete', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            issuer,
            authorization_endpoint: `${issuer}/authorize`,
            token_endpoint: `${issuer}/oauth/token`,
            registration_endpoint: `${issuer}/oauth/register`,
          }),
        ),
      ),
    );
    dialog.open.mockRejectedValue(new Error('Twenty connection was canceled.'));
    await cacheOAuthClientId({
      issuer,
      redirectUri,
      clientId: 'deleted-client',
    });

    await expect(connectWorkspace(issuer)).rejects.toThrow('canceled');

    expect(dialog.open).toHaveBeenCalledTimes(1);
    expect(dialog.open).toHaveBeenCalledWith(
      expect.stringContaining('clientId=deleted-client'),
    );
    expect(
      await getCachedOAuthClientId({ issuer, redirectUri }),
    ).toBeUndefined();
  });
});
