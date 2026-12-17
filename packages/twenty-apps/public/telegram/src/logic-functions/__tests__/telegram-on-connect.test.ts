import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  TELEGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const mocks = vi.hoisted(() => ({
  getConnection: vi.fn(),
  listMessageChannels: vi.fn(),
  createMessageChannel: vi.fn(),
  updateMessageChannel: vi.fn(),
  reportConnectionAuthFailure: vi.fn(),
  kvSet: vi.fn(),
  kvGet: vi.fn(),
  enqueueJobs: vi.fn(),
  getUnipileAccount: vi.fn(),
  getUnipileUser: vi.fn(),
  linkTelegramBotUser: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getConnection: mocks.getConnection,
  listMessageChannels: mocks.listMessageChannels,
  createMessageChannel: mocks.createMessageChannel,
  updateMessageChannel: mocks.updateMessageChannel,
  reportConnectionAuthFailure: mocks.reportConnectionAuthFailure,
  enqueueJobs: mocks.enqueueJobs,
  kv: { get: mocks.kvGet, set: mocks.kvSet },
}));

vi.mock('src/unipile/utils/get-unipile-account.util', () => ({
  getUnipileAccount: mocks.getUnipileAccount,
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

vi.mock('src/logic-functions/utils/link-telegram-bot-user.util', () => ({
  linkTelegramBotUser: mocks.linkTelegramBotUser,
}));

const { telegramOnConnectHandler } =
  await import('src/logic-functions/telegram-on-connect');

const LINKED_ACCOUNT_KV: Record<string, string> = {
  'telegram-unipile-account-linked-at:acc_1': '2026-12-01T09:00:00.000Z',
};

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'telegram',
  connectedAccountId: 'connected-account-id',
};

const CONTEXT = { workspaceId: 'workspace-1' };

const connect = () => telegramOnConnectHandler(PAYLOAD, CONTEXT);

const setContactsOnlySettings = () =>
  mocks.kvGet.mockImplementation(async (key: string) =>
    key === 'telegram-settings:connected-account-id'
      ? { importPolicy: 'CONTACTS_ONLY' }
      : (LINKED_ACCOUNT_KV[key] ?? null),
  );

describe('telegramOnConnectHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    mocks.getConnection.mockResolvedValue({
      externalAccountId: 'acc_1',
      workspaceMemberId: 'member-ada',
      name: 'Ada Lovelace',
      handle: 'ada_lovelace',
    });
    mocks.linkTelegramBotUser.mockResolvedValue({
      outcome: 'LINKED',
      telegramUserId: '42',
    });
    mocks.listMessageChannels.mockResolvedValue([]);
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      user_id: '42',
      name: 'Ada Lovelace',
    });
    mocks.getUnipileUser.mockResolvedValue({
      id: '42',
      public_identifier: 'Ada_Lovelace',
      display_name: 'Ada',
    });
    mocks.createMessageChannel.mockResolvedValue({ id: 'channel-id' });
    mocks.kvGet.mockImplementation(
      async (key: string) => LINKED_ACCOUNT_KV[key] ?? null,
    );
  });

  it('creates a private channel on the member Telegram username and imports nothing until conversations are selected', async () => {
    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINKED',
      messageChannelId: 'channel-id',
    });

    expect(mocks.linkTelegramBotUser).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      unipileAccountId: 'acc_1',
      workspaceId: 'workspace-1',
      workspaceMemberId: 'member-ada',
      name: 'Ada Lovelace',
      handle: 'ada_lovelace',
    });
    expect(mocks.createMessageChannel).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      handle: 'ada_lovelace',
      displayName: 'Ada',
      visibility: 'METADATA',
      participantHandleFieldUniversalIdentifier:
        TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
      messagingProvider: {
        universalIdentifier: TELEGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    });
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'unipile-account:acc_1',
      undefined,
      { scope: 'SERVER' },
    );
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'telegram-settings:connected-account-id',
      { importPolicy: 'SELECTED' },
    );
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('imports the most recent conversations of a connection on Contacts only once Telegram handed them over', async () => {
    setContactsOnlySettings();

    await connect();

    expect(mocks.kvSet).toHaveBeenCalledWith(
      'telegram-history-import:connected-account-id',
      expect.objectContaining({
        status: 'IMPORTING',
        importPolicy: 'CONTACTS_ONLY',
        conversationLimit: 100,
      }),
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ delayMs: 60 * 1000 }),
    );
  });

  it('names the channel after the member Telegram user id when they have no username', async () => {
    mocks.getUnipileUser.mockResolvedValue({ id: '42', display_name: 'Ada' });

    await connect();

    expect(mocks.createMessageChannel).toHaveBeenCalledWith(
      expect.objectContaining({ handle: '42', displayName: 'Ada' }),
    );
  });

  it('falls back to the account when the member profile cannot be read', async () => {
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));

    await connect();

    expect(mocks.createMessageChannel).toHaveBeenCalledWith(
      expect.objectContaining({ handle: '42', displayName: 'Ada Lovelace' }),
    );
  });

  it('fails the connection when Unipile exposes neither a username nor a user id for the account', async () => {
    mocks.getUnipileAccount.mockResolvedValue({ id: 'acc_1', user_id: '' });
    mocks.getUnipileUser.mockResolvedValue({ id: '', display_name: 'Ada' });

    await expect(connect()).rejects.toThrow(
      'Unipile account acc_1 exposes no Telegram username or user id',
    );
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });

  it('syncs conversations without the bot when the Telegram account belongs to another workspace', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    setContactsOnlySettings();
    mocks.linkTelegramBotUser.mockResolvedValue({ outcome: 'LINK_CONFLICT' });

    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINK_CONFLICT',
      messageChannelId: 'channel-id',
    });

    expect(mocks.reportConnectionAuthFailure).not.toHaveBeenCalled();
    expect(mocks.createMessageChannel).toHaveBeenCalledOnce();
    expect(mocks.enqueueJobs).toHaveBeenCalledOnce();
  });

  it('syncs conversations when linking the bot fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.linkTelegramBotUser.mockRejectedValue(new Error('Core API down'));

    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINK_FAILED',
      messageChannelId: 'channel-id',
    });
    expect(mocks.reportConnectionAuthFailure).not.toHaveBeenCalled();
  });

  it('syncs conversations even when the bot cannot recognize the account', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.linkTelegramBotUser.mockResolvedValue({ outcome: 'NO_USER_ID' });

    await expect(connect()).resolves.toEqual({
      botOutcome: 'NO_USER_ID',
      messageChannelId: 'channel-id',
    });
    expect(mocks.reportConnectionAuthFailure).not.toHaveBeenCalled();
  });

  it('reuses the channel of a reconnected account and imports its conversations again', async () => {
    setContactsOnlySettings();
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: true },
    ]);

    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINKED',
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
    expect(mocks.updateMessageChannel).not.toHaveBeenCalled();
    expect(mocks.kvSet).not.toHaveBeenCalledWith(
      'telegram-settings:connected-account-id',
      expect.anything(),
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledOnce();
  });

  it('leaves a connection disconnected since this attempt was queued as it is', async () => {
    mocks.kvGet.mockResolvedValue(null);
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: false },
    ]);

    await expect(connect()).resolves.toEqual({
      messageChannelId: null,
    });
    expect(mocks.updateMessageChannel).not.toHaveBeenCalled();
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
    expect(mocks.kvSet).not.toHaveBeenCalled();
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('turns sync back on for the channel a disconnect kept', async () => {
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: false },
    ]);

    await expect(connect()).resolves.toEqual({
      botOutcome: 'LINKED',
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.updateMessageChannel).toHaveBeenCalledExactlyOnceWith({
      id: 'existing-channel-id',
      isSyncEnabled: true,
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });
});
