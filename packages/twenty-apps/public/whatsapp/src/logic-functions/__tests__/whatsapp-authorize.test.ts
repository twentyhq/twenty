import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createAuthLink: vi.fn(),
}));

vi.mock('@unipile/sdk', () => ({
  UnipileHostedAuth: class {
    createAuthLink = mocks.createAuthLink;
  },
}));

const { whatsappAuthorizeHandler } =
  await import('src/logic-functions/whatsapp-authorize');

describe('whatsappAuthorizeHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('UNIPILE_API_KEY', 'unipile-key');
    vi.stubEnv('UNIPILE_HOSTED_AUTH_DOMAIN', '');
    mocks.createAuthLink.mockResolvedValue({
      data: { link: 'https://account.unipile.com/qr-page' },
      response: { status: 200 },
    });
  });

  it('sends the member to a page that only offers the WhatsApp QR code', async () => {
    await expect(
      whatsappAuthorizeHandler({
        connectionProviderId: 'provider-id',
        connectionProviderName: 'whatsapp',
        callbackUrl: 'https://twenty.example/apps/callback?state=signed-state',
      }),
    ).resolves.toEqual({
      authorizationUrl: 'https://account.unipile.com/qr-page',
    });

    const { body } = mocks.createAuthLink.mock.calls[0][0];

    expect(body).toMatchObject({
      providers: ['whatsapp'],
      redirect_uri: 'https://twenty.example/apps/callback?state=signed-state',
      config: { whatsapp: { allow_methods: ['qr'] } },
    });
    expect(body).not.toHaveProperty('state');
    expect(body).not.toHaveProperty('domain');
  });

  it('serves the Unipile page on the configured custom domain', async () => {
    vi.stubEnv('UNIPILE_HOSTED_AUTH_DOMAIN', 'auth.example.com');

    await whatsappAuthorizeHandler({
      connectionProviderId: 'provider-id',
      connectionProviderName: 'whatsapp',
      callbackUrl: 'https://twenty.example/apps/callback?state=signed-state',
    });

    expect(mocks.createAuthLink.mock.calls[0][0].body).toMatchObject({
      domain: 'auth.example.com',
    });
  });

  it('re-authenticates the Unipile account of the connection being reconnected', async () => {
    await whatsappAuthorizeHandler({
      connectionProviderId: 'provider-id',
      connectionProviderName: 'whatsapp',
      callbackUrl: 'https://twenty.example/apps/callback?state=signed-state',
      reconnectingConnection: {
        id: 'connection-id',
        externalAccountId: 'acc_1',
      },
    });

    const { body } = mocks.createAuthLink.mock.calls[0][0];

    expect(body).toMatchObject({
      account_id: 'acc_1',
      redirect_uri: 'https://twenty.example/apps/callback?state=signed-state',
    });
    expect(body).not.toHaveProperty('providers');
  });

  it('asks for a new connection when the reconnected Unipile account no longer exists', async () => {
    mocks.createAuthLink.mockResolvedValueOnce({
      data: undefined,
      error: { status: 404, type: 'api/resource_not_found' },
      response: { status: 404 },
    });

    await expect(
      whatsappAuthorizeHandler({
        connectionProviderId: 'provider-id',
        connectionProviderName: 'whatsapp',
        callbackUrl: 'https://twenty.example/apps/callback?state=signed-state',
        reconnectingConnection: {
          id: 'connection-id',
          externalAccountId: 'acc_1',
        },
      }),
    ).rejects.toThrow('Add a new connection instead of reconnecting this one.');
  });
});
