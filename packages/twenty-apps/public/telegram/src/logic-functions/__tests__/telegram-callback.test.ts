import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUnipileAccount: vi.fn(),
  getUnipileUser: vi.fn(),
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  updateAccount: vi.fn(),
  removeAccount: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: mocks.kvGet, set: mocks.kvSet },
}));

vi.mock('@unipile/sdk', () => ({
  UnipileAccounts: class {
    updateAccount = mocks.updateAccount;
    removeAccount = mocks.removeAccount;
  },
}));

vi.mock('src/unipile/utils/get-unipile-account.util', () => ({
  getUnipileAccount: mocks.getUnipileAccount,
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

const { telegramCallbackHandler } =
  await import('src/logic-functions/telegram-callback');

const payload = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'telegram',
  httpMethod: 'GET' as const,
  queryStringParameters: { account_id: 'acc_1' },
  headers: {},
  body: null,
  rawBody: null,
};

const context = { workspaceId: 'workspace-id' };

const buildAccount = (name: string) => ({
  id: 'acc_1',
  provider: 'telegram',
  name,
  user_id: '42',
  created_at: new Date().toISOString(),
});

const ADA_PROFILE = {
  id: '42',
  public_identifier: 'Ada_Lovelace',
  display_name: 'Ada Lovelace',
};

const expectedProfileRequest = {
  accountId: 'acc_1',
  userId: 'me',
  deadlineAtMs: expect.any(Number),
};

describe('telegramCallbackHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('UNIPILE_API_KEY', 'unipile-key');
    mocks.getUnipileUser.mockResolvedValue(ADA_PROFILE);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('refuses an account Unipile reports as connected in another workspace', async () => {
    mocks.kvGet.mockResolvedValue('other-workspace-id');

    await expect(
      telegramCallbackHandler(
        {
          ...payload,
          queryStringParameters: {
            error_title: 'Account already exists',
            error_detail: 'acc_existing',
          },
        },
        context,
      ),
    ).rejects.toThrow(
      'This Telegram account is already connected in another workspace. Disconnect it there to connect it here.',
    );
    expect(mocks.kvGet).toHaveBeenCalledExactlyOnceWith(
      'unipile-account:acc_existing',
      { scope: 'SERVER' },
    );
    expect(mocks.getUnipileAccount).not.toHaveBeenCalled();
  });

  it('reports the Unipile error when its detail names no Telegram account', async () => {
    mocks.kvGet.mockResolvedValue('workspace-id');
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
      provider: 'linkedin',
    });

    await expect(
      telegramCallbackHandler(
        {
          ...payload,
          queryStringParameters: {
            error_title: 'Account already exists',
            error_detail: 'acc_existing',
          },
        },
        context,
      ),
    ).rejects.toThrow('Account already exists: acc_existing');
  });

  it('reconnects an account already linked in this workspace', async () => {
    mocks.kvGet.mockResolvedValue('workspace-id');
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    });

    await expect(
      telegramCallbackHandler(
        {
          ...payload,
          queryStringParameters: {
            error_title: 'Account already exists',
            error_detail: 'acc_1',
          },
        },
        context,
      ),
    ).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: 'ada_lovelace',
      name: 'Ada Lovelace',
    });
    expect(mocks.getUnipileAccount).toHaveBeenCalledExactlyOnceWith('acc_1');
  });

  it('refuses to reconnect an account no workspace has claimed', async () => {
    mocks.kvGet.mockResolvedValue(null);
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
    });

    await expect(
      telegramCallbackHandler(
        {
          ...payload,
          queryStringParameters: {
            error_title: 'Account already exists',
            error_detail: 'acc_1',
          },
        },
        context,
      ),
    ).rejects.toThrow('Account already exists: acc_1');
    expect(mocks.getUnipileAccount).not.toHaveBeenCalled();
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('names the connection after the Telegram profile and its username', async () => {
    mocks.getUnipileAccount.mockResolvedValue(buildAccount('42'));

    await expect(telegramCallbackHandler(payload, context)).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: 'ada_lovelace',
      name: 'Ada Lovelace',
    });
    expect(mocks.getUnipileAccount).toHaveBeenCalledExactlyOnceWith('acc_1');
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith(
      expectedProfileRequest,
    );
  });

  it('refuses a new account another workspace claimed', async () => {
    mocks.getUnipileAccount.mockResolvedValue(buildAccount('Ada'));
    mocks.kvGet.mockResolvedValueOnce('other-workspace-id');

    await expect(telegramCallbackHandler(payload, context)).rejects.toThrow(
      'Unipile account acc_1 is connected in another workspace',
    );
  });

  it('records the workspace on the Unipile account it just linked', async () => {
    mocks.getUnipileAccount.mockResolvedValue(buildAccount('Ada Lovelace'));

    await telegramCallbackHandler(payload, context);

    expect(mocks.updateAccount).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        path: { account_id: 'acc_1' },
        body: { metadata: { workspaceId: 'workspace-id' } },
      }),
    );
    expect(mocks.kvSet).toHaveBeenCalledExactlyOnceWith(
      'telegram-unipile-account-linked-at:acc_1',
      expect.any(String),
    );
  });

  it('leaves an account another QR code created untouched', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    });

    await expect(telegramCallbackHandler(payload, context)).rejects.toThrow(
      'was not created by this QR code',
    );
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('reconnects an account this workspace claimed long before this QR code', async () => {
    mocks.kvGet.mockResolvedValueOnce('workspace-id');
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    });

    await expect(
      telegramCallbackHandler(payload, context),
    ).resolves.toMatchObject({
      externalAccountId: 'acc_1',
    });
  });

  it('uses the Telegram user id as handle when the member has no username', async () => {
    mocks.getUnipileAccount.mockResolvedValue(buildAccount('42'));
    mocks.getUnipileUser.mockResolvedValue({
      id: '42',
      display_name: 'Ada Lovelace',
    });

    await expect(telegramCallbackHandler(payload, context)).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: '42',
      name: 'Ada Lovelace',
    });
  });

  it('refuses and removes a new account that exposes no username or user id, before claiming it', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
      user_id: '',
    });
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));
    mocks.removeAccount.mockResolvedValue({ response: { status: 200 } });

    await expect(telegramCallbackHandler(payload, context)).rejects.toThrow(
      'shows no username or user id',
    );
    expect(mocks.removeAccount).toHaveBeenCalledWith(
      expect.objectContaining({ path: { account_id: 'acc_1' } }),
    );
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('refuses without removing an account this workspace claimed when a repeated sign-in exposes no username or user id', async () => {
    mocks.kvGet.mockResolvedValue('workspace-id');
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
      user_id: '',
    });
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));

    await expect(telegramCallbackHandler(payload, context)).rejects.toThrow(
      'shows no username or user id',
    );
    expect(mocks.removeAccount).not.toHaveBeenCalled();
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('refuses without removing it an already linked account that exposes no username or user id', async () => {
    mocks.kvGet.mockResolvedValue('workspace-id');
    mocks.getUnipileAccount.mockResolvedValue({
      ...buildAccount('Ada Lovelace'),
      user_id: '',
    });
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));

    await expect(
      telegramCallbackHandler(
        {
          ...payload,
          queryStringParameters: {
            error_title: 'Account already exists',
            error_detail: 'acc_1',
          },
        },
        context,
      ),
    ).rejects.toThrow('shows no username or user id');
    expect(mocks.removeAccount).not.toHaveBeenCalled();
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('keeps a profile name made of emoji only', async () => {
    mocks.getUnipileAccount.mockResolvedValue(buildAccount('42'));
    mocks.getUnipileUser.mockResolvedValue({
      ...ADA_PROFILE,
      display_name: '❤️',
    });

    await expect(telegramCallbackHandler(payload, context)).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: 'ada_lovelace',
      name: '❤️',
    });
  });

  it('names the connection after the account when the profile has no name', async () => {
    mocks.getUnipileAccount.mockResolvedValue(buildAccount('Ada Lovelace'));
    mocks.getUnipileUser.mockResolvedValue({
      ...ADA_PROFILE,
      display_name: '',
    });

    await expect(telegramCallbackHandler(payload, context)).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: 'ada_lovelace',
      name: 'Ada Lovelace',
    });
  });

  it('caps the profile read by the time the callback has left', async () => {
    const startAtMs = Date.now();

    vi.useFakeTimers({ now: startAtMs });
    mocks.getUnipileAccount.mockImplementation(async () => {
      vi.setSystemTime(startAtMs + 8_500);

      return buildAccount('42');
    });
    mocks.getUnipileUser.mockRejectedValue(new Error('The request timed out'));

    await expect(telegramCallbackHandler(payload, context)).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: '42',
      name: '42',
    });
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: 'me',
      deadlineAtMs: startAtMs + 9_000,
    });
  });

  it('skips the profile read when the callback has no time left', async () => {
    const startAtMs = Date.now();

    vi.useFakeTimers({ now: startAtMs });
    mocks.getUnipileAccount.mockImplementation(async () => {
      vi.setSystemTime(startAtMs + 9_500);

      return buildAccount('Ada Lovelace');
    });

    await expect(telegramCallbackHandler(payload, context)).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: '42',
      name: 'Ada Lovelace',
    });
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('names the connection after its user id when no name can be read', async () => {
    mocks.getUnipileAccount.mockResolvedValue(buildAccount('42'));
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));

    await expect(telegramCallbackHandler(payload, context)).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: '42',
      name: '42',
    });
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith(
      expectedProfileRequest,
    );
  });
});
