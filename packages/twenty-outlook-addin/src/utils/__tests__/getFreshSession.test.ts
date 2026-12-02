import { afterEach, describe, expect, it, vi } from 'vitest';

import { type Session } from '../../types/Session';
import { getFreshSession } from '../getFreshSession';
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
} from '../sessionStore';

const expiredSession: Session = {
  issuer: 'https://acme.twenty.com',
  clientId: 'client-id',
  tokenEndpoint: 'https://acme.twenty.com/oauth/token',
  revocationEndpoint: null,
  accessToken: 'old-access',
  refreshToken: 'old-refresh',
  expiresAt: Date.now() - 1000,
};

const jsonResponse = ({ status, body }: { status: number; body: unknown }) =>
  new Response(JSON.stringify(body), { status });

describe('getFreshSession', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns a valid session without refreshing', async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);
    await writeStoredSession({
      ...expiredSession,
      expiresAt: Date.now() + 3_600_000,
    });

    await expect(getFreshSession()).resolves.toMatchObject({
      accessToken: 'old-access',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shares one refresh between concurrent callers and stores the rotated token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        status: 200,
        body: {
          access_token: 'new-access',
          refresh_token: 'new-refresh',
          expires_in: 3600,
        },
      }),
    );

    vi.stubGlobal('fetch', fetchMock);
    await writeStoredSession(expiredSession);

    const [first, second] = await Promise.all([
      getFreshSession(),
      getFreshSession(),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first?.accessToken).toBe('new-access');
    expect(second?.accessToken).toBe('new-access');
    expect((await readStoredSession())?.refreshToken).toBe('new-refresh');
  });

  it('signs out when Twenty rejects the refresh token', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ status: 400, body: { error: 'invalid_grant' } }),
        ),
    );
    await writeStoredSession(expiredSession);

    await expect(getFreshSession()).resolves.toBeNull();
    expect(await readStoredSession()).toBeNull();
  });

  it('keeps the session when Twenty is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await writeStoredSession(expiredSession);

    await expect(getFreshSession()).rejects.toThrow('Could not reach Twenty');
    expect(await readStoredSession()).not.toBeNull();
  });

  it('keeps the session when Twenty fails to refresh it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ status: 500, body: {} })),
    );
    await writeStoredSession(expiredSession);

    await expect(getFreshSession()).rejects.toThrow(
      'Twenty returned an error (500).',
    );
    expect(await readStoredSession()).not.toBeNull();
  });

  it('refreshes a token that expires within the margin', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        status: 200,
        body: {
          access_token: 'new-access',
          refresh_token: 'new-refresh',
          expires_in: 3600,
        },
      }),
    );

    vi.stubGlobal('fetch', fetchMock);
    await writeStoredSession({
      ...expiredSession,
      expiresAt: Date.now() + 30_000,
    });

    await expect(getFreshSession()).resolves.toMatchObject({
      accessToken: 'new-access',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not bring back a session signed out during the refresh', async () => {
    let resolveRefresh: (response: Response) => void = () => {};

    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    vi.stubGlobal('fetch', fetchMock);
    await writeStoredSession(expiredSession);

    const refresh = getFreshSession();

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());

    clearStoredSession();
    resolveRefresh(
      jsonResponse({
        status: 200,
        body: {
          access_token: 'new-access',
          refresh_token: 'new-refresh',
          expires_in: 3600,
        },
      }),
    );

    await expect(refresh).resolves.toBeNull();
    expect(await readStoredSession()).toBeNull();
  });

  it('keeps a session connected again while the old one was being refused', async () => {
    let resolveRefresh: (response: Response) => void = () => {};

    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    vi.stubGlobal('fetch', fetchMock);
    await writeStoredSession(expiredSession);

    const refresh = getFreshSession();

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const newSession = {
      ...expiredSession,
      refreshToken: 'other-refresh',
      expiresAt: Date.now() + 3_600_000,
    };

    await writeStoredSession(newSession);
    resolveRefresh(
      jsonResponse({ status: 400, body: { error: 'invalid_grant' } }),
    );

    await expect(refresh).resolves.toMatchObject({
      refreshToken: 'other-refresh',
    });
    expect((await readStoredSession())?.refreshToken).toBe('other-refresh');
  });
});
