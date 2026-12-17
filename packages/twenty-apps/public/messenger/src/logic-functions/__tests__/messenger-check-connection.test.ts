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

const { messengerCheckConnectionHandler } =
  await import('src/logic-functions/messenger-check-connection');

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'messenger',
  connectedAccountId: 'connection-id',
};

describe('messengerCheckConnectionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'account-id' });
  });

  it('should report nothing for a running account', async () => {
    mocks.getUnipileAccount.mockResolvedValue({ status: 'running' });

    await expect(messengerCheckConnectionHandler(PAYLOAD)).resolves.toEqual({
      status: 'OK',
    });
    expect(mocks.getUnipileAccount).toHaveBeenCalledExactlyOnceWith(
      'account-id',
    );
  });

  it('should ask the member to reconnect a signed out account', async () => {
    mocks.getUnipileAccount.mockResolvedValue({ status: 'disconnected' });

    await expect(messengerCheckConnectionHandler(PAYLOAD)).resolves.toEqual({
      status: 'ERROR',
      title: 'Messenger signed you out',
      description: 'Reconnect your account to keep syncing.',
    });
  });

  it('should warn about an account Unipile reports as degraded', async () => {
    mocks.getUnipileAccount.mockResolvedValue({ status: 'degraded' });

    await expect(
      messengerCheckConnectionHandler(PAYLOAD),
    ).resolves.toMatchObject({
      status: 'WARNING',
      title: 'Messenger sync is interrupted',
    });
  });

  it('should throw for a connection without a Unipile account', async () => {
    mocks.getConnection.mockResolvedValue({ externalAccountId: null });

    await expect(messengerCheckConnectionHandler(PAYLOAD)).rejects.toThrow(
      'has no Unipile account',
    );
    expect(mocks.getUnipileAccount).not.toHaveBeenCalled();
  });
});
