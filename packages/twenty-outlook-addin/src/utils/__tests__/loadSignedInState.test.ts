import { afterEach, describe, expect, it, vi } from 'vitest';

import { TwentyRequestError } from '../../errors/TwentyRequestError';
import { type Session } from '../../types/Session';
import { loadSignedInState } from '../loadSignedInState';
import { readStoredSession, writeStoredSession } from '../sessionStore';

const api = vi.hoisted(() => ({ fetchCurrentWorkspace: vi.fn() }));

vi.mock('../fetchCurrentWorkspace', () => ({
  fetchCurrentWorkspace: api.fetchCurrentWorkspace,
}));

const session: Session = {
  issuer: 'https://acme.twenty.com',
  clientId: 'client-id',
  tokenEndpoint: 'https://acme.twenty.com/oauth/token',
  revocationEndpoint: null,
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresAt: Date.now() + 3_600_000,
};

describe('loadSignedInState', () => {
  afterEach(() => {
    api.fetchCurrentWorkspace.mockReset();
    vi.unstubAllGlobals();
  });

  it('is signed out without a stored session', async () => {
    await expect(loadSignedInState()).resolves.toEqual({
      status: 'signed-out',
      errorMessage: null,
    });
  });

  it('clears the session Twenty no longer accepts', async () => {
    await writeStoredSession(session);
    api.fetchCurrentWorkspace.mockRejectedValue(
      new TwentyRequestError({ message: 'Unauthorized', status: 401 }),
    );

    await expect(loadSignedInState()).resolves.toEqual({
      status: 'signed-out',
      errorMessage: 'Your Twenty session has ended. Connect again.',
    });
    expect(await readStoredSession()).toBeNull();
  });

  it('says the session ended when Twenty refuses its refresh token', async () => {
    await writeStoredSession({ ...session, expiresAt: Date.now() - 1000 });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'invalid_grant' }), {
          status: 400,
        }),
      ),
    );

    await expect(loadSignedInState()).resolves.toEqual({
      status: 'signed-out',
      errorMessage: 'Your Twenty session has ended. Connect again.',
    });
  });

  it('keeps the session on other errors', async () => {
    await writeStoredSession(session);
    api.fetchCurrentWorkspace.mockRejectedValue(new Error('Network down'));

    await expect(loadSignedInState()).resolves.toEqual({
      status: 'signed-out',
      errorMessage: 'Network down',
    });
    expect(await readStoredSession()).not.toBeNull();
  });
});
