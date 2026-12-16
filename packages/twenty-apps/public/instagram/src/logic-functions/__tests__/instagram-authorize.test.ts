import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createAuthLink: vi.fn(),
}));

vi.mock('@unipile/sdk', () => ({
  UnipileHostedAuth: class {
    createAuthLink = mocks.createAuthLink;
  },
}));

const { instagramAuthorizeHandler } =
  await import('src/logic-functions/instagram-authorize');

describe('instagramAuthorizeHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('UNIPILE_API_KEY', 'unipile-key');
    mocks.createAuthLink.mockResolvedValue({
      data: { link: 'https://account.unipile.com/sign-in-page' },
    });
  });

  it('sends the member to the Unipile page they sign in to Instagram on', async () => {
    await expect(
      instagramAuthorizeHandler({
        connectionProviderId: 'provider-id',
        connectionProviderName: 'instagram',
        callbackUrl: 'https://twenty.example/apps/callback?state=signed-state',
      }),
    ).resolves.toEqual({
      authorizationUrl: 'https://account.unipile.com/sign-in-page',
    });

    const { body } = mocks.createAuthLink.mock.calls[0][0];

    expect(body).toMatchObject({
      providers: ['instagram'],
      redirect_uri: 'https://twenty.example/apps/callback?state=signed-state',
    });
    expect(body).not.toHaveProperty('state');
  });
});
