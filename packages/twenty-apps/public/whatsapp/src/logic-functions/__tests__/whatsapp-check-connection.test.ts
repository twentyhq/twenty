import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getConnection: vi.fn(),
  getUnipileAccount: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  getConnection: mocks.getConnection,
}));

vi.mock('src/unipile/utils/get-unipile-account.util', () => ({
  getUnipileAccount: mocks.getUnipileAccount,
}));

const { whatsappCheckConnectionHandler } =
  await import('src/logic-functions/whatsapp-check-connection');

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'whatsapp',
  connectedAccountId: 'connection-id',
};

describe('whatsappCheckConnectionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'account-id' });
  });

  it('should report nothing for a running account', async () => {
    mocks.getUnipileAccount.mockResolvedValue({ status: 'running' });

    await expect(whatsappCheckConnectionHandler(PAYLOAD)).resolves.toEqual({
      status: 'OK',
    });
    expect(mocks.getUnipileAccount).toHaveBeenCalledExactlyOnceWith(
      'account-id',
    );
  });

  it('should ask the member to reconnect a signed out account', async () => {
    mocks.getUnipileAccount.mockResolvedValue({ status: 'disconnected' });

    await expect(whatsappCheckConnectionHandler(PAYLOAD)).resolves.toEqual({
      status: 'ERROR',
      title: 'This connection was unlinked from your phone',
      description: 'Reconnect your account to keep syncing.',
    });
  });

  it('should warn about an account Unipile reports as degraded', async () => {
    mocks.getUnipileAccount.mockResolvedValue({ status: 'degraded' });

    await expect(
      whatsappCheckConnectionHandler(PAYLOAD),
    ).resolves.toMatchObject({
      status: 'WARNING',
      title: 'WhatsApp sync is interrupted',
    });
  });

  it('should throw for a connection without a Unipile account', async () => {
    mocks.getConnection.mockResolvedValue({ externalAccountId: null });

    await expect(whatsappCheckConnectionHandler(PAYLOAD)).rejects.toThrow(
      'has no Unipile account',
    );
    expect(mocks.getUnipileAccount).not.toHaveBeenCalled();
  });
});
