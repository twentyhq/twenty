import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PERSON_LINKEDIN_LINK_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/person-linkedin-link-field-universal-identifier.constant';
import { LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

const mocks = vi.hoisted(() => ({
  getConnection: vi.fn(),
  listMessageChannels: vi.fn(),
  createMessageChannel: vi.fn(),
  updateMessageChannel: vi.fn(),
  kvSet: vi.fn(),
  kvGet: vi.fn(),
  enqueueJobs: vi.fn(),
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

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

const { linkedinOnConnectHandler } =
  await import('src/logic-functions/linkedin-on-connect');

const LINKED_ACCOUNT_KV: Record<string, string> = {
  'linkedin-unipile-account-linked-at:acc_1': '2026-12-01T09:00:00.000Z',
};

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'linkedin',
  connectedAccountId: 'connected-account-id',
};

const setAllChatsSettings = () =>
  mocks.kvGet.mockImplementation(async (key: string) =>
    key === 'linkedin-settings:connected-account-id'
      ? { importPolicy: 'ALL' }
      : (LINKED_ACCOUNT_KV[key] ?? null),
  );

describe('linkedinOnConnectHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue({ externalAccountId: 'acc_1' });
    mocks.listMessageChannels.mockResolvedValue([]);
    mocks.getUnipileUser.mockResolvedValue({
      id: 'ACoME',
      display_name: 'Ada Lovelace',
      public_identifier: 'ada-lovelace',
    });
    mocks.createMessageChannel.mockResolvedValue({ id: 'channel-id' });
    mocks.kvGet.mockImplementation(
      async (key: string) => LINKED_ACCOUNT_KV[key] ?? null,
    );
  });

  it('keeps a flat copy of the person LinkedIn field id, since deployed functions stub nested SDK constants', () => {
    expect(PERSON_LINKEDIN_LINK_FIELD_UNIVERSAL_IDENTIFIER).toBe(
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.linkedinLink
        .universalIdentifier,
    );
  });

  it('creates a private channel on the member profile that replies go through, claims the account and imports nothing until conversations are selected', async () => {
    await expect(linkedinOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'channel-id',
    });

    expect(mocks.createMessageChannel).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      handle: 'https://www.linkedin.com/in/ada-lovelace',
      displayName: 'Ada Lovelace',
      visibility: 'METADATA',
      participantHandleFieldUniversalIdentifier:
        PERSON_LINKEDIN_LINK_FIELD_UNIVERSAL_IDENTIFIER,
      messagingProvider: {
        universalIdentifier: LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    });
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'unipile-account:acc_1',
      undefined,
      { scope: 'SERVER' },
    );
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'linkedin-settings:connected-account-id',
      { importPolicy: 'SELECTED' },
    );
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('imports the most recent conversations of a connection on All chats', async () => {
    setAllChatsSettings();

    await linkedinOnConnectHandler(PAYLOAD);

    expect(mocks.kvSet).toHaveBeenCalledWith(
      'linkedin-history-import:connected-account-id',
      expect.objectContaining({
        status: 'IMPORTING',
        importPolicy: 'ALL',
        conversationLimit: 50,
      }),
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledOnce();
  });

  it('reuses the channel of a reconnected account and imports its conversations again', async () => {
    setAllChatsSettings();
    mocks.listMessageChannels.mockResolvedValue([
      {
        id: 'existing-channel-id',
        isSyncEnabled: true,
        messagingProviderUniversalIdentifier:
          LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    ]);

    await expect(linkedinOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
    expect(mocks.updateMessageChannel).not.toHaveBeenCalled();
    expect(mocks.kvSet).not.toHaveBeenCalledWith(
      'linkedin-settings:connected-account-id',
      expect.anything(),
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledOnce();
  });

  it('lets members reply through a reconnected channel created before replies existed', async () => {
    mocks.listMessageChannels.mockResolvedValue([
      {
        id: 'existing-channel-id',
        isSyncEnabled: true,
        messagingProviderUniversalIdentifier: null,
      },
    ]);

    await expect(linkedinOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.updateMessageChannel).toHaveBeenCalledExactlyOnceWith({
      id: 'existing-channel-id',
      messagingProvider: {
        universalIdentifier: LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });

  it('leaves a connection disconnected since this attempt was queued as it is', async () => {
    mocks.kvGet.mockResolvedValue(null);
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'existing-channel-id', isSyncEnabled: false },
    ]);

    await expect(linkedinOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: null,
    });
    expect(mocks.updateMessageChannel).not.toHaveBeenCalled();
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
    expect(mocks.kvSet).not.toHaveBeenCalled();
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('turns sync back on for the channel a disconnect kept', async () => {
    mocks.listMessageChannels.mockResolvedValue([
      {
        id: 'existing-channel-id',
        isSyncEnabled: false,
        messagingProviderUniversalIdentifier:
          LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    ]);

    await expect(linkedinOnConnectHandler(PAYLOAD)).resolves.toEqual({
      messageChannelId: 'existing-channel-id',
    });
    expect(mocks.updateMessageChannel).toHaveBeenCalledExactlyOnceWith({
      id: 'existing-channel-id',
      isSyncEnabled: true,
    });
    expect(mocks.createMessageChannel).not.toHaveBeenCalled();
  });
});
