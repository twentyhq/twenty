import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUnipileAccount: vi.fn(),
  getUnipileUser: vi.fn(),
  updateAccount: vi.fn(),
  removeAccount: vi.fn(),
  kvGet: vi.fn(),
  kvSet: vi.fn(),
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

const { linkedinCallbackHandler } =
  await import('src/logic-functions/linkedin-callback');

const buildPayload = (
  queryStringParameters: Record<string, string | undefined>,
) => ({
  connectionProviderId: 'provider-id',
  connectionProviderName: 'linkedin',
  httpMethod: 'GET' as const,
  queryStringParameters,
  headers: {},
  body: null,
  rawBody: null,
});

const context = { workspaceId: 'workspace-id' };

describe('linkedinCallbackHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('UNIPILE_API_KEY', 'unipile-key');
    mocks.getUnipileUser.mockResolvedValue({
      id: 'ACoME',
      public_identifier: 'ada-lovelace',
    });
  });

  it('returns the LinkedIn account Unipile redirected back with', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      name: 'Ada Lovelace',
      user_id: 'ACoME',
      created_at: new Date().toISOString(),
    });

    await expect(
      linkedinCallbackHandler(buildPayload({ account_id: 'acc_1' }), context),
    ).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: 'https://www.linkedin.com/in/ada-lovelace',
      name: 'Ada Lovelace',
    });
    expect(mocks.getUnipileAccount).toHaveBeenCalledExactlyOnceWith('acc_1');
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: 'me',
      deadlineAtMs: expect.any(Number),
    });
  });

  it('refuses an account another workspace claimed', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      name: 'Ada Lovelace',
      user_id: 'ACoME',
      created_at: new Date().toISOString(),
    });
    mocks.kvGet.mockResolvedValueOnce('other-workspace-id');

    await expect(
      linkedinCallbackHandler(buildPayload({ account_id: 'acc_1' }), context),
    ).rejects.toThrow(
      'Unipile account acc_1 is connected in another workspace',
    );
    expect(mocks.kvGet).toHaveBeenCalledExactlyOnceWith(
      'unipile-account:acc_1',
      { scope: 'SERVER' },
    );
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('records the workspace on the Unipile account it just linked', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      user_id: 'ACoME',
      created_at: new Date().toISOString(),
    });

    await linkedinCallbackHandler(
      buildPayload({ account_id: 'acc_1' }),
      context,
    );

    expect(mocks.updateAccount).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        path: { account_id: 'acc_1' },
        body: { metadata: { workspaceId: 'workspace-id' } },
      }),
    );
    expect(mocks.kvSet).toHaveBeenCalledExactlyOnceWith(
      'linkedin-unipile-account-linked-at:acc_1',
      expect.any(String),
    );
  });

  it('leaves an account another sign-in created untouched', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      user_id: 'ACoME',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    });

    await expect(
      linkedinCallbackHandler(buildPayload({ account_id: 'acc_1' }), context),
    ).rejects.toThrow('was not created by this sign-in');
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('reconnects an account this workspace claimed long before this sign-in', async () => {
    mocks.kvGet.mockResolvedValueOnce('workspace-id');
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      user_id: 'ACoME',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    });

    await expect(
      linkedinCallbackHandler(buildPayload({ account_id: 'acc_1' }), context),
    ).resolves.toMatchObject({
      externalAccountId: 'acc_1',
    });
  });

  it('leaves the connection name to Twenty when Unipile has no account name', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      user_id: 'ACoME',
      created_at: new Date().toISOString(),
    });

    await expect(
      linkedinCallbackHandler(buildPayload({ account_id: 'acc_1' }), context),
    ).resolves.toEqual({
      externalAccountId: 'acc_1',
      handle: 'https://www.linkedin.com/in/ada-lovelace',
    });
    expect(mocks.getUnipileAccount).toHaveBeenCalledExactlyOnceWith('acc_1');
  });

  it('refuses and removes a new account whose profile cannot be read, before claiming it', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      name: 'Ada Lovelace',
      user_id: 'ACoME',
      created_at: new Date().toISOString(),
    });
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));
    mocks.removeAccount.mockResolvedValue({ response: { status: 200 } });

    await expect(
      linkedinCallbackHandler(buildPayload({ account_id: 'acc_1' }), context),
    ).rejects.toThrow('could not read this LinkedIn profile');
    expect(mocks.removeAccount).toHaveBeenCalledWith(
      expect.objectContaining({ path: { account_id: 'acc_1' } }),
    );
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });

  it('keeps an account this workspace already claimed when its profile cannot be read', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      provider: 'linkedin',
      name: 'Ada Lovelace',
      user_id: 'ACoME',
      created_at: new Date().toISOString(),
    });
    mocks.kvGet.mockResolvedValueOnce('workspace-id');
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));

    await expect(
      linkedinCallbackHandler(buildPayload({ account_id: 'acc_1' }), context),
    ).rejects.toThrow('could not read this LinkedIn profile');
    expect(mocks.removeAccount).not.toHaveBeenCalled();
  });

  it('connects no account and reports no error when the member cancels the sign-in', async () => {
    await expect(
      linkedinCallbackHandler(
        buildPayload({
          error_title: 'Canceled',
          error_detail: 'Authentication canceled by the user',
        }),
        context,
      ),
    ).resolves.toBeNull();

    expect(mocks.getUnipileAccount).not.toHaveBeenCalled();
  });

  it('fails with the reason Unipile gives when the sign-in fails', async () => {
    await expect(
      linkedinCallbackHandler(
        buildPayload({
          error_title: 'Invalid credentials',
          error_detail: 'The password is incorrect',
        }),
        context,
      ),
    ).rejects.toThrow('Invalid credentials: The password is incorrect');
    expect(mocks.updateAccount).not.toHaveBeenCalled();
  });
});
