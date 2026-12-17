import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createAuthLink: vi.fn(),
}));

vi.mock('@unipile/sdk', () => ({
  UnipileHostedAuth: class {
    createAuthLink = mocks.createAuthLink;
  },
}));

const { messengerAuthorizeHandler } =
  await import('src/logic-functions/messenger-authorize');

describe('messengerAuthorizeHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('UNIPILE_API_KEY', 'unipile-key');
    mocks.createAuthLink.mockResolvedValue({
      data: { link: 'https://account.unipile.com/sign-in-page' },
    });
  });

  it('sends the member to the Unipile page they sign in to Messenger on', async () => {
    await expect(
      messengerAuthorizeHandler({
        connectionProviderId: 'provider-id',
        connectionProviderName: 'messenger',
        callbackUrl: 'https://twenty.example/apps/callback?state=signed-state',
      }),
    ).resolves.toEqual({
      authorizationUrl: 'https://account.unipile.com/sign-in-page',
    });

    const { body } = mocks.createAuthLink.mock.calls[0][0];

    expect(body).toMatchObject({
      providers: ['facebook'],
      redirect_uri: 'https://twenty.example/apps/callback?state=signed-state',
    });
    expect(body).not.toHaveProperty('state');
  });
});
