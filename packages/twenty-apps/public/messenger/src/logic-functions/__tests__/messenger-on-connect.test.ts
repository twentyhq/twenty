import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MESSENGER_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const mocks = vi.hoisted(() => ({
  getConnection: vi.fn(),
  listMessageChannels: vi.fn(),
  createMessageChannel: vi.fn(),
  updateMessageChannel: vi.fn(),
  kvSet: vi.fn(),
  kvGet: vi.fn(),
  enqueueJobs: vi.fn(),
  getUnipileAccount: vi.fn(),
  getUnipileUser: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  getConnection: mocks.getConnection,
  listMessageChannels: mocks.listMessageChannels,
  createMessageChannel: mocks.createMessageChannel,
  updateMessageChannel: mocks.updateMessageChannel,
  enqueueJobs: mocks.enqueueJobs,
  kv: { get: mocks.kvGet, set: mocks.kvSet },
}));

vi.mock('src/unipile/utils/get-unipile-account.util', () => ({
  getUnipileAccount: mocks.getUnipileAccount,
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

const { messengerOnConnectHandler } =
  await import('src/logic-functions/messenger-on-connect');

const LINKED_ACCOUNT_KV: Record<string, string> = {
  'messenger-unipile-account-linked-at:acc_1': '2026-12-01T09:00:00.000Z',
};

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'messenger',
  connectedAccountId: 'connected-account-id',
};

const setContactsOnlySettings = () =>
  mocks.kvGet.mockImplementation(async (key: string) =>
    key === 'messenger-settings:connected-account-id'
      ? { importPolicy: 'CONTACTS_ONLY' }
      : (LINKED_ACCOUNT_KV[key] ?? null),
  );

describe('messengerOnConnectHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'acc_1' });
    mocks.listMessageChannels.mockResolvedValue([]);
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      user_id: '17841400000000001',
      name: 'ada.lovelace',
    });
    mocks.getUnipileUser.mockResolvedValue({
      id: '17841400000000001',
      public_identifier: 'ada.lovelace',
      display_name: 'Ada Lovelace',
    });
    mocks.createMessageChannel.mockResolvedValue({ id: 'channel-id' });
    mocks.kvGet.mockImplementation(
      async (key: string) => LINKED_ACCOUNT_KV[key] ?? null,
    );
  });

  it('creates a private channel on the member Messenger profile that replies go through, claims the account and imports nothing until conversations are selected', async () => {
    await expect(messengerOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'channel-id',
    });

    expect(mocks.createMessageChannel).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      handle: 'https://www.facebook.com/ada.lovelace',
      displayName: 'Ada Lovelace',
      visibility: 'METADATA',
      participantHandleFieldUniversalIdentifier:
        PERSON_MESSENGER_PROFILE_FIELD_UNIVERSAL_IDENTIFIER,
      messagingProvider: {
        universalIdentifier: MESSENGER_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    });
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'unipile-account:acc_1',
      undefined,
      { scope: 'SERVER' },
    );
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'messenger-settings:connected-account-id',
      { importPolicy: 'SELECTED' },
    );
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('imports the most recent conversations of a connection on Contacts only once Messenger handed them over', async () => {
    setContactsOnlySettings();

    await messengerOnConnectHandler(PAYLOAD);

    expect(mocks.kvSet).toHaveBeenCalledWith(
      'messenger-history-import:connected-account-id',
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

  it('reads the member username from the account name when the profile cannot be read', async () => {
    mocks.getUnipileUser.mockRejectedValue(new Error('Unipile is down'));

    await messengerOnConnectHandler(PAYLOAD);

    expect(mocks.createMessageChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        handle: 'https://www.facebook.com/ada.lovelace',
        displayName: undefined,
      }),
    );
  });

  it('caps the profile read so a rate limited Unipile leaves time for the account name', async () => {
    const startedAtMs = Date.now();

    mocks.getUnipileUser.mockRejectedValue(new Error('rate limited'));

    await messengerOnConnectHandler(PAYLOAD);

    const [{ deadlineAtMs }] = mocks.getUnipileUser.mock.calls[0];

    expect(deadlineAtMs - startedAtMs).toBeLessThanOrEqual(5_000);
    expect(mocks.createMessageChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        handle: 'https://www.facebook.com/ada.lovelace',
      }),
    );
  });

  it('fails the connection when Unipile exposes no username for the account', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      user_id: '17841400000000001',
    });
    mocks.getUnipileUser.mockResolvedValue({
      id: '17841400000000001',
      display_name: 'Ada',
    });

    await expect(messengerOnConnectHandler(PAYLOAD)).rejects.toThrow(
      'Unipile account acc_1 exposes no Messenger username',
    );
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });

  it('reuses the channel of a reconnected account and imports its conversations again', async () => {
    setContactsOnlySettings();
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: true },
    ]);

    await expect(messengerOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
    expect(mocks.updateMessageChannel).not.toHaveBeenCalled();
    expect(mocks.getUnipileAccount).not.toHaveBeenCalled();
    expect(mocks.kvSet).not.toHaveBeenCalledWith(
      'messenger-settings:connected-account-id',
      expect.anything(),
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledOnce();
  });

  it('leaves a connection disconnected since this attempt was queued as it is', async () => {
    mocks.kvGet.mockResolvedValue(null);
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: false },
    ]);

    await expect(messengerOnConnectHandler(PAYLOAD)).resolves.toEqual({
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

    await expect(messengerOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.updateMessageChannel).toHaveBeenCalledExactlyOnceWith({
      id: 'existing-channel-id',
      isSyncEnabled: true,
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });
});
