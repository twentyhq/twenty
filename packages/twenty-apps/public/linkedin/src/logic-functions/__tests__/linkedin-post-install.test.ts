import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

const mocks = vi.hoisted(() => ({
  kvStore: new Map<string, unknown>(),
  listConnections: vi.fn(),
  listMessageChannels: vi.fn(),
  updateMessageChannel: vi.fn(),
  enqueueLinkedinBackfillPersonFilesJob: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  definePostInstallLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: {
    get: async (key: string) => mocks.kvStore.get(key) ?? null,
    set: async (key: string, value: unknown) => {
      mocks.kvStore.set(key, value);
    },
  },
  listConnections: mocks.listConnections,
  listMessageChannels: mocks.listMessageChannels,
  updateMessageChannel: mocks.updateMessageChannel,
}));

vi.mock(
  'src/logic-functions/utils/enqueue-linkedin-backfill-person-files-job.util',
  () => ({
    enqueueLinkedinBackfillPersonFilesJob:
      mocks.enqueueLinkedinBackfillPersonFilesJob,
  }),
);

const { linkedinPostInstallHandler } =
  await import('src/logic-functions/linkedin-post-install');

describe('linkedinPostInstallHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.kvStore.clear();
    mocks.listMessageChannels.mockResolvedValue([]);
    mocks.listConnections.mockResolvedValue([
      { id: 'never-saved' },
      { id: 'saved-other-setting' },
      { id: 'chose-contacts-only' },
    ]);
    mocks.kvStore.set('linkedin-settings:saved-other-setting', {
      contactAutoCreationPolicy: 'NONE',
    });
    mocks.kvStore.set('linkedin-settings:chose-contacts-only', {
      importPolicy: 'CONTACTS_ONLY',
    });
  });

  it('lets members reply in the channels connected before replies existed', async () => {
    mocks.listMessageChannels.mockResolvedValue([
      { id: 'channel-1', messagingProviderUniversalIdentifier: null },
      {
        id: 'channel-2',
        messagingProviderUniversalIdentifier:
          LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    ]);

    await expect(
      linkedinPostInstallHandler({ newVersion: '1.2.0' }),
    ).resolves.toEqual({
      boundChannelCount: 1,
      keptOnAllChatsConnectionCount: 0,
      hasStartedPersonFilesBackfill: false,
    });
    expect(mocks.listMessageChannels).toHaveBeenCalledExactlyOnceWith();
    expect(mocks.updateMessageChannel).toHaveBeenCalledExactlyOnceWith({
      id: 'channel-1',
      messagingProvider: {
        universalIdentifier: LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    });
  });

  it('keeps members connected before the Selected chats default on All chats', async () => {
    await expect(
      linkedinPostInstallHandler({
        previousVersion: '1.1.0',
        newVersion: '1.2.0',
      }),
    ).resolves.toEqual({
      boundChannelCount: 0,
      keptOnAllChatsConnectionCount: 2,
      hasStartedPersonFilesBackfill: true,
    });

    expect(mocks.kvStore.get('linkedin-settings:never-saved')).toEqual({
      importPolicy: 'ALL',
    });
    expect(mocks.kvStore.get('linkedin-settings:saved-other-setting')).toEqual({
      contactAutoCreationPolicy: 'NONE',
      importPolicy: 'ALL',
    });
    expect(mocks.kvStore.get('linkedin-settings:chose-contacts-only')).toEqual({
      importPolicy: 'CONTACTS_ONLY',
    });
  });

  it.each([
    ['a fresh install', undefined],
    ['an upgrade from a version that already had files on People', '1.7.0'],
  ])('changes nothing on %s', async (_label, previousVersion) => {
    await expect(
      linkedinPostInstallHandler({ previousVersion, newVersion: '1.8.0' }),
    ).resolves.toEqual({
      boundChannelCount: 0,
      keptOnAllChatsConnectionCount: 0,
      hasStartedPersonFilesBackfill: false,
    });

    expect(mocks.listConnections).not.toHaveBeenCalled();
    expect(mocks.kvStore.has('linkedin-settings:never-saved')).toBe(false);
    expect(mocks.enqueueLinkedinBackfillPersonFilesJob).not.toHaveBeenCalled();
  });

  it('starts the person files backfill on an upgrade from a version without it', async () => {
    await expect(
      linkedinPostInstallHandler({
        previousVersion: '1.6.1',
        newVersion: '1.7.0',
      }),
    ).resolves.toEqual({
      boundChannelCount: 0,
      keptOnAllChatsConnectionCount: 0,
      hasStartedPersonFilesBackfill: true,
    });

    expect(
      mocks.enqueueLinkedinBackfillPersonFilesJob,
    ).toHaveBeenCalledExactlyOnceWith({
      importedBefore: expect.any(String),
      pageIndex: 0,
    });
  });
});
