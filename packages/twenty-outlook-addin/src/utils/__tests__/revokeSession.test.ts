import { afterEach, describe, expect, it, vi } from 'vitest';

import { type Session } from '../../types/Session';
import { revokeSession } from '../revokeSession';

const session: Session = {
  issuer: 'https://acme.twenty.com',
  clientId: 'client-id',
  tokenEndpoint: 'https://acme.twenty.com/oauth/token',
  revocationEndpoint: 'https://acme.twenty.com/oauth/revoke',
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresAt: Date.now() + 3_600_000,
};

describe('revokeSession', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('revokes the refresh token for this client', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }));

    vi.stubGlobal('fetch', fetchMock);

    await revokeSession(session);

    const [url, init] = fetchMock.mock.calls[0];

    expect(url).toBe('https://acme.twenty.com/oauth/revoke');
    expect(Object.fromEntries(init.body)).toEqual({
      token: 'refresh',
      token_type_hint: 'refresh_token',
      client_id: 'client-id',
    });
  });

  it('does nothing without a revocation endpoint', async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    await revokeSession({ ...session, revocationEndpoint: null });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a failed revoke', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{}', { status: 500 })),
    );

    await expect(revokeSession(session)).rejects.toThrow(
      'Twenty returned an error (500).',
    );
  });
});
