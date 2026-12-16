import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  listUnipileInboxIds: vi.fn(),
  listMostRecentUnipileChats: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
  kv: { get: mocks.kvGet, set: mocks.kvSet },
}));

vi.mock('src/unipile/utils/list-unipile-inbox-ids.util', () => ({
  listUnipileInboxIds: mocks.listUnipileInboxIds,
}));

vi.mock('src/unipile/utils/list-most-recent-unipile-chats.util', () => ({
  listMostRecentUnipileChats: mocks.listMostRecentUnipileChats,
}));

const { linkedinListRecipientOptionsHandler } =
  await import('src/logic-functions/linkedin-list-recipient-options');

const NOW = new Date('2026-12-08T10:00:00.000Z');
const CONNECTION = {
  id: 'my-account',
  name: 'Ada LinkedIn',
  externalAccountId: 'acc_1',
  userWorkspaceId: 'ada-member',
};
const CONTEXT = { userWorkspaceId: CONNECTION.userWorkspaceId };
const INPUT = { connectedAccountId: CONNECTION.id };
const CACHE_KEY = 'linkedin-recipient-options:my-account';

const GRACE_CHAT = {
  id: 'chat-grace',
  name: 'Grace Hopper',
  is_group: false,
  is_1to1: true,
  user: {
    id: 'grace-provider-id',
    display_name: 'Grace Hopper',
    public_identifier: 'grace-hopper',
    public_picture_url: 'https://media.licdn.com/grace.jpg',
  },
};
const GRACE_OPTION = {
  value: 'https://www.linkedin.com/in/grace-hopper',
  label: 'Grace Hopper',
  logoUrl: 'https://media.licdn.com/grace.jpg',
};

describe('linkedinListRecipientOptionsHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    mocks.listConnections.mockResolvedValue([CONNECTION]);
    mocks.kvGet.mockResolvedValue(undefined);
    mocks.listUnipileInboxIds.mockResolvedValue(['inbox-1']);
    mocks.listMostRecentUnipileChats.mockResolvedValue([GRACE_CHAT]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists the people of the most recent conversations of the selected account', async () => {
    mocks.listMostRecentUnipileChats.mockResolvedValue([
      GRACE_CHAT,
      {
        id: 'chat-alan',
        name: 'Alan',
        is_group: false,
        is_1to1: true,
        participants: [
          { is_self: true, user: { id: 'me', display_name: 'Ada' } },
          {
            is_self: false,
            user: { id: 'alan-provider-id', display_name: '' },
          },
        ],
      },
    ]);

    expect(await linkedinListRecipientOptionsHandler(INPUT, CONTEXT)).toEqual([
      GRACE_OPTION,
      {
        value: 'https://www.linkedin.com/in/alan-provider-id',
        label: 'https://www.linkedin.com/in/alan-provider-id',
      },
    ]);
    expect(mocks.listMostRecentUnipileChats).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      inboxIds: ['inbox-1'],
      limit: 100,
      deadlineAtMs: NOW.getTime() + 20 * 1000,
    });
  });

  it('leaves out group conversations and lists a person once', async () => {
    mocks.listMostRecentUnipileChats.mockResolvedValue([
      GRACE_CHAT,
      { ...GRACE_CHAT, id: 'chat-grace-other-inbox' },
      {
        id: 'chat-group',
        name: 'Compilers',
        is_group: true,
        is_1to1: false,
        participants: [
          { is_self: false, user: { id: 'alan', display_name: 'Alan' } },
          { is_self: false, user: { id: 'edsger', display_name: 'Edsger' } },
        ],
      },
    ]);

    expect(await linkedinListRecipientOptionsHandler(INPUT, CONTEXT)).toEqual([
      GRACE_OPTION,
    ]);
  });

  it('reuses the options listed in the last five minutes', async () => {
    mocks.kvGet.mockResolvedValue({
      fetchedAtMs: NOW.getTime() - 4 * 60 * 1000,
      options: [GRACE_OPTION],
    });

    expect(await linkedinListRecipientOptionsHandler(INPUT, CONTEXT)).toEqual([
      GRACE_OPTION,
    ]);
    expect(mocks.kvGet).toHaveBeenCalledExactlyOnceWith(CACHE_KEY);
    expect(mocks.listMostRecentUnipileChats).not.toHaveBeenCalled();
  });

  it('lists the conversations again once the stored options are older', async () => {
    mocks.kvGet.mockResolvedValue({
      fetchedAtMs: NOW.getTime() - 6 * 60 * 1000,
      options: [],
    });

    expect(await linkedinListRecipientOptionsHandler(INPUT, CONTEXT)).toEqual([
      GRACE_OPTION,
    ]);
    expect(mocks.kvSet).toHaveBeenCalledExactlyOnceWith(CACHE_KEY, {
      fetchedAtMs: NOW.getTime(),
      options: [GRACE_OPTION],
    });
  });

  it.each([
    ['no account is selected', {}],
    ['the account is a variable', { connectedAccountId: '{{trigger.id}}' }],
    ['the account belongs to another member', { connectedAccountId: 'theirs' }],
  ])('returns no options when %s', async (_title, input) => {
    mocks.listConnections.mockResolvedValue([
      CONNECTION,
      { ...CONNECTION, id: 'theirs', userWorkspaceId: 'grace-member' },
    ]);

    expect(await linkedinListRecipientOptionsHandler(input, CONTEXT)).toEqual(
      [],
    );
    expect(mocks.kvGet).not.toHaveBeenCalled();
    expect(mocks.listMostRecentUnipileChats).not.toHaveBeenCalled();
  });

  it('returns no options without a requesting member', async () => {
    expect(
      await linkedinListRecipientOptionsHandler(INPUT, {
        userWorkspaceId: null,
      }),
    ).toEqual([]);
    expect(mocks.listConnections).not.toHaveBeenCalled();
  });

  it('propagates a Unipile failure to the workflow editor without storing options', async () => {
    mocks.listMostRecentUnipileChats.mockRejectedValue(
      new Error('Unipile list inbox chats failed (500)'),
    );

    await expect(
      linkedinListRecipientOptionsHandler(INPUT, CONTEXT),
    ).rejects.toThrow('Unipile list inbox chats failed (500)');
    expect(mocks.kvSet).not.toHaveBeenCalled();
  });
});
