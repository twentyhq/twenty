import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCoreClientFake } from 'src/__tests__/utils/create-core-client-fake';
import { googleChatRemoveUserLinkHandler } from 'src/logic-functions/google-chat-remove-user-link';

const { clientHolder, hasRolesPermissionMock } = vi.hoisted(() => {
  const clientHolder: {
    client?: ReturnType<typeof createCoreClientFake>['client'];
  } = {};

  return { clientHolder, hasRolesPermissionMock: vi.fn() };
});

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return clientHolder.client;
  }),
}));

vi.mock('src/logic-functions/utils/current-user-has-roles-permission', () => ({
  currentUserHasRolesPermission: hasRolesPermissionMock,
}));

const LINKS = [
  { id: 'link-1', googleChatUserId: 'users/1', workspaceMemberId: 'member-1' },
  { id: 'link-2', googleChatUserId: 'users/2', workspaceMemberId: 'member-2' },
];

describe('unlinking Google Chat accounts from Twenty', () => {
  let coreFake: ReturnType<typeof createCoreClientFake>;

  const remove = ({
    id,
    workspaceMemberId,
  }: {
    id?: string;
    workspaceMemberId: string | null;
  }) =>
    googleChatRemoveUserLinkHandler({ body: { id } }, { workspaceMemberId });

  beforeEach(() => {
    coreFake = createCoreClientFake({ links: LINKS });
    clientHolder.client = coreFake.client;
    hasRolesPermissionMock.mockResolvedValue(false);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('unlinks the accounts of the calling member', async () => {
    await expect(remove({ workspaceMemberId: 'member-1' })).resolves.toEqual({
      success: true,
      message: 'Unlinked the Google Chat account.',
    });
    expect(coreFake.state.links).toEqual([LINKS[1]]);
  });

  it('lets a member unlink their own account by id', async () => {
    await expect(
      remove({ id: 'link-1', workspaceMemberId: 'member-1' }),
    ).resolves.toMatchObject({ success: true });
    expect(coreFake.state.links).toEqual([LINKS[1]]);
  });

  it('refuses to unlink the account of another member', async () => {
    await expect(
      remove({ id: 'link-2', workspaceMemberId: 'member-1' }),
    ).resolves.toMatchObject({ success: false, message: 'Not allowed' });
    expect(coreFake.state.links).toEqual(LINKS);
  });

  it('lets a member with the roles permission unlink anyone', async () => {
    hasRolesPermissionMock.mockResolvedValue(true);

    await expect(
      remove({ id: 'link-2', workspaceMemberId: 'member-1' }),
    ).resolves.toMatchObject({ success: true });
    expect(coreFake.state.links).toEqual([LINKS[0]]);
  });

  it('asks for an id when no workspace member is calling', async () => {
    await expect(remove({ workspaceMemberId: null })).resolves.toMatchObject({
      success: false,
      message: 'Missing required fields',
    });
    expect(coreFake.state.links).toEqual(LINKS);
  });

  it('refuses a caller that is not a member unless it has the roles permission', async () => {
    await expect(
      remove({ id: 'link-1', workspaceMemberId: null }),
    ).resolves.toMatchObject({ success: false, message: 'Not allowed' });
    expect(coreFake.state.links).toEqual(LINKS);
  });

  it('succeeds when the member has no linked account', async () => {
    await expect(remove({ workspaceMemberId: 'member-3' })).resolves.toEqual({
      success: true,
      message: 'No Google Chat account was linked.',
    });
    expect(coreFake.state.links).toEqual(LINKS);
  });

  it('reports a failed removal', async () => {
    clientHolder.client = {
      ...coreFake.client,
      mutation: async () => {
        throw new Error('database down');
      },
    };

    await expect(remove({ workspaceMemberId: 'member-1' })).resolves.toEqual({
      success: false,
      message: 'Could not unlink the Google Chat account',
      error: 'database down',
    });
  });
});
