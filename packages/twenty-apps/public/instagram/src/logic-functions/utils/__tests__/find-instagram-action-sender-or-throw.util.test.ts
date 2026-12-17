import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  listMessageChannels: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  listConnections: mocks.listConnections,
  listMessageChannels: mocks.listMessageChannels,
}));

const { findInstagramActionSenderOrThrow } =
  await import('src/logic-functions/utils/find-instagram-action-sender-or-throw.util');

const CONTEXT = { userWorkspaceId: 'member-1' };

const buildConnection = ({
  id,
  handle,
  name = handle,
  scope = 'USER',
  userWorkspaceId = 'member-1',
}: {
  id: string;
  handle: string;
  name?: string;
  scope?: 'USER' | 'WORKSPACE';
  userWorkspaceId?: string;
}) => ({
  id,
  handle,
  name,
  scope,
  userWorkspaceId,
  externalAccountId: `unipile-${id}`,
});

const ADA = buildConnection({
  id: 'connection-ada',
  handle: 'https://www.instagram.com/ada.lovelace',
  name: 'Ada Lovelace',
});

const SUPPORT = buildConnection({
  id: 'connection-support',
  handle: 'https://www.instagram.com/twenty.support',
  scope: 'WORKSPACE',
  userWorkspaceId: 'member-2',
});

const syncingChannelsOf = (...connectedAccountIds: string[]) =>
  connectedAccountIds.map((connectedAccountId) => ({
    id: `channel-${connectedAccountId}`,
    connectedAccountId,
    isSyncEnabled: true,
  }));

describe('findInstagramActionSenderOrThrow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listMessageChannels.mockResolvedValue(
      syncingChannelsOf('connection-ada', 'connection-support'),
    );
  });

  it('sends from the only account available to the run', async () => {
    mocks.listConnections.mockResolvedValue([ADA]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        context: CONTEXT,
      }),
    ).resolves.toEqual({
      connectedAccountId: 'connection-ada',
      unipileAccountId: 'unipile-connection-ada',
    });
  });

  it('refuses to pick between several accounts and lists them', async () => {
    mocks.listConnections.mockResolvedValue([ADA, SUPPORT]);
    mocks.listMessageChannels.mockResolvedValue(
      syncingChannelsOf('connection-ada', 'connection-support'),
    );

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        context: CONTEXT,
      }),
    ).rejects.toThrow(
      'Several Instagram accounts are available to this run, so name the one to use: https://www.instagram.com/ada.lovelace (Ada Lovelace), https://www.instagram.com/twenty.support.',
    );
  });

  it('sends from the account named by its handle', async () => {
    mocks.listConnections.mockResolvedValue([ADA, SUPPORT]);
    mocks.listMessageChannels.mockResolvedValue(
      syncingChannelsOf('connection-ada', 'connection-support'),
    );

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        senderAccount: ' HTTPS://www.instagram.com/twenty.support ',
        context: CONTEXT,
      }),
    ).resolves.toEqual({
      connectedAccountId: 'connection-support',
      unipileAccountId: 'unipile-connection-support',
    });
  });

  it('sends from the account named by its connection id', async () => {
    mocks.listConnections.mockResolvedValue([ADA, SUPPORT]);
    mocks.listMessageChannels.mockResolvedValue(
      syncingChannelsOf('connection-ada', 'connection-support'),
    );

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        senderAccount: 'connection-ada',
        context: CONTEXT,
      }),
    ).resolves.toMatchObject({ connectedAccountId: 'connection-ada' });
  });

  it('refuses a handle several accounts share, and lists them with their id', async () => {
    mocks.listConnections.mockResolvedValue([
      ADA,
      { ...SUPPORT, handle: ADA.handle, name: ADA.name },
    ]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        senderAccount: ADA.handle,
        context: CONTEXT,
      }),
    ).rejects.toThrow(
      `Several Instagram accounts use the handle ${ADA.handle}, so name the one to use by its id: ${ADA.handle} (Ada Lovelace) [id connection-ada], ${ADA.handle} (Ada Lovelace) [id connection-support].`,
    );
  });

  it('sends from an account sharing its handle when named by its id', async () => {
    mocks.listConnections.mockResolvedValue([
      ADA,
      { ...SUPPORT, handle: ADA.handle, name: ADA.name },
    ]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        senderAccount: 'connection-support',
        context: CONTEXT,
      }),
    ).resolves.toMatchObject({ connectedAccountId: 'connection-support' });
  });

  it('fails when the named account is not available to the run', async () => {
    mocks.listConnections.mockResolvedValue([ADA]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        senderAccount: 'https://www.instagram.com/grace.hopper',
        context: CONTEXT,
      }),
    ).rejects.toThrow(
      'No Instagram account https://www.instagram.com/grace.hopper is available to this run. Available accounts: https://www.instagram.com/ada.lovelace (Ada Lovelace).',
    );
  });

  it('leaves out the accounts disconnected in Twenty, whose channel no longer syncs', async () => {
    const archivedAda = { ...ADA, id: 'connection-ada-archived' };

    mocks.listConnections.mockResolvedValue([archivedAda, ADA]);
    mocks.listMessageChannels.mockResolvedValue([
      {
        id: 'channel-archived',
        connectedAccountId: 'connection-ada-archived',
        isSyncEnabled: false,
      },
      ...syncingChannelsOf('connection-ada'),
    ]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        context: CONTEXT,
      }),
    ).resolves.toMatchObject({ connectedAccountId: 'connection-ada' });
  });

  it('refuses the only account when it was disconnected in Twenty', async () => {
    mocks.listConnections.mockResolvedValue([ADA]);
    mocks.listMessageChannels.mockResolvedValue([
      {
        id: 'channel-ada',
        connectedAccountId: 'connection-ada',
        isSyncEnabled: false,
      },
    ]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        context: CONTEXT,
      }),
    ).rejects.toThrow('No Instagram account is available to this run.');
  });

  it('leaves out the accounts whose session ended', async () => {
    mocks.listConnections.mockResolvedValue([
      ADA,
      { ...SUPPORT, authFailedAt: '2026-12-01T00:00:00.000Z' },
    ]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        context: CONTEXT,
      }),
    ).resolves.toMatchObject({ connectedAccountId: 'connection-ada' });
  });

  it('leaves out the personal accounts of other members', async () => {
    mocks.listConnections.mockResolvedValue([
      ADA,
      buildConnection({
        id: 'connection-grace',
        handle: 'https://www.instagram.com/grace.hopper',
        userWorkspaceId: 'member-2',
      }),
    ]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: undefined,
        context: CONTEXT,
      }),
    ).resolves.toMatchObject({ connectedAccountId: 'connection-ada' });
  });

  it('sends from the account a workflow picked', async () => {
    mocks.listConnections.mockResolvedValue([ADA, SUPPORT]);

    await expect(
      findInstagramActionSenderOrThrow({
        connectedAccountId: 'connection-support',
        context: CONTEXT,
      }),
    ).resolves.toMatchObject({ connectedAccountId: 'connection-support' });
  });
});
