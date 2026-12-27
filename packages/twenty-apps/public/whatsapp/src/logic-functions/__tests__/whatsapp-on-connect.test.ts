import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PERSON_PHONES_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/person-phones-field-universal-identifier.constant';
import { WHATSAPP_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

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

const { whatsappOnConnectHandler } =
  await import('src/logic-functions/whatsapp-on-connect');

const LINKED_ACCOUNT_KV: Record<string, string> = {
  'whatsapp-unipile-account-linked-at:acc_1': '2026-12-01T09:00:00.000Z',
};

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'whatsapp',
  connectedAccountId: 'connected-account-id',
};

const setContactsOnlySettings = () =>
  mocks.kvGet.mockImplementation(async (key: string) =>
    key === 'whatsapp-settings:connected-account-id'
      ? { importPolicy: 'CONTACTS_ONLY' }
      : (LINKED_ACCOUNT_KV[key] ?? null),
  );

describe('whatsappOnConnectHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'acc_1' });
    mocks.listMessageChannels.mockResolvedValue([]);
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      user_id: '33611111111@s.whatsapp.net',
      name: 'Ada Lovelace',
    });
    mocks.createMessageChannel.mockResolvedValue({ id: 'channel-id' });
    mocks.kvGet.mockImplementation(
      async (key: string) => LINKED_ACCOUNT_KV[key] ?? null,
    );
  });

  it('keeps a flat copy of the person Phones field id, since deployed functions stub nested SDK constants', () => {
    expect(PERSON_PHONES_FIELD_UNIVERSAL_IDENTIFIER).toBe(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.phones
        .universalIdentifier,
    );
  });

  it('creates a private channel on the member phone number that replies go through, claims the account and imports nothing until conversations are selected', async () => {
    await expect(whatsappOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'channel-id',
    });

    expect(mocks.createMessageChannel).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      handle: '+33611111111',
      displayName: 'Ada Lovelace',
      visibility: 'METADATA',
      participantHandleFieldUniversalIdentifier:
        PERSON_PHONES_FIELD_UNIVERSAL_IDENTIFIER,
      messagingProvider: {
        universalIdentifier: WHATSAPP_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    });
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'unipile-account:acc_1',
      undefined,
      { scope: 'SERVER' },
    );
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'whatsapp-settings:connected-account-id',
      { importPolicy: 'SELECTED' },
    );
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('imports the most recent conversations of a connection on Contacts only once WhatsApp handed them over', async () => {
    setContactsOnlySettings();

    await whatsappOnConnectHandler(PAYLOAD);

    expect(mocks.kvSet).toHaveBeenCalledWith(
      'whatsapp-history-import:connected-account-id',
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

  it('reads the member phone number from the account name when Unipile puts it there', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      user_id: '199912345678901@lid',
      name: '+33 6 11 11 11 11',
    });

    await whatsappOnConnectHandler(PAYLOAD);

    expect(mocks.createMessageChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        handle: '+33611111111',
        displayName: undefined,
      }),
    );
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('falls back to the member own profile when the account carries no phone number', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      user_id: '199912345678901@lid',
      name: 'Ada Lovelace',
    });
    mocks.getUnipileUser.mockResolvedValue({
      id: '199912345678901@lid',
      public_identifier: '33611111111',
      display_name: 'Ada',
    });

    await whatsappOnConnectHandler(PAYLOAD);

    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: 'me',
    });
    expect(mocks.createMessageChannel).toHaveBeenCalledWith(
      expect.objectContaining({ handle: '+33611111111', displayName: 'Ada' }),
    );
  });

  it('fails the connection when Unipile exposes no phone number for the account', async () => {
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      user_id: '199912345678901@lid',
    });
    mocks.getUnipileUser.mockResolvedValue({
      id: '199912345678901@lid',
      display_name: 'Ada',
    });

    await expect(whatsappOnConnectHandler(PAYLOAD)).rejects.toThrow(
      'Unipile account acc_1 exposes no WhatsApp phone number',
    );
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });

  it('reuses the channel of a reconnected account and imports its conversations again', async () => {
    setContactsOnlySettings();
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: true },
    ]);

    await expect(whatsappOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
    expect(mocks.getUnipileAccount).not.toHaveBeenCalled();
    expect(mocks.kvSet).not.toHaveBeenCalledWith(
      'whatsapp-settings:connected-account-id',
      expect.anything(),
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledOnce();
  });

  it('leaves a connection disconnected since this attempt was queued as it is', async () => {
    mocks.kvGet.mockResolvedValue(null);
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: false },
    ]);

    await expect(whatsappOnConnectHandler(PAYLOAD)).resolves.toEqual({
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

    await expect(whatsappOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.updateMessageChannel).toHaveBeenCalledExactlyOnceWith({
      id: 'existing-channel-id',
      isSyncEnabled: true,
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });
});
