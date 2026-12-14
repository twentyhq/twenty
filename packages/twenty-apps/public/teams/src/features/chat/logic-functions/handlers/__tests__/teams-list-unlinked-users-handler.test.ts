import { beforeEach, describe, expect, it, vi } from 'vitest';

import { teamsListUnlinkedUsersHandler } from 'src/features/chat/logic-functions/handlers/teams-list-unlinked-users-handler';

const {
  hasRolesPermissionMock,
  getTeamsWorkspaceGraphAccessMock,
  collectGraphUsersMock,
  fetchGraphJsonMock,
  listLinkedTeamsUserAadObjectIdsMock,
  readTeamsDirectoryMatchRunOutcomeMock,
  coreApiClientMock,
} = vi.hoisted(() => ({
  hasRolesPermissionMock: vi.fn(),
  getTeamsWorkspaceGraphAccessMock: vi.fn(),
  collectGraphUsersMock: vi.fn(),
  fetchGraphJsonMock: vi.fn(),
  listLinkedTeamsUserAadObjectIdsMock: vi.fn(),
  readTeamsDirectoryMatchRunOutcomeMock: vi.fn(),
  coreApiClientMock: vi.fn(function () {
    return {};
  }),
}));

vi.mock(
  'src/features/chat/logic-functions/utils/current-user-has-roles-permission',
  () => ({ currentUserHasRolesPermission: hasRolesPermissionMock }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/get-teams-workspace-graph-access',
  () => ({ getTeamsWorkspaceGraphAccess: getTeamsWorkspaceGraphAccessMock }),
);

vi.mock('src/features/chat/logic-functions/utils/collect-graph-users', () => ({
  collectGraphUsers: collectGraphUsersMock,
}));

vi.mock(
  'src/features/transcripts/logic-functions/utils/fetch-graph-json',
  () => ({ fetchGraphJson: fetchGraphJsonMock }),
);

vi.mock(
  'src/features/chat/logic-functions/data/list-linked-teams-user-aad-object-ids',
  () => ({
    listLinkedTeamsUserAadObjectIdsOrThrow: listLinkedTeamsUserAadObjectIdsMock,
  }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/read-teams-directory-match-run-outcome',
  () => ({
    readTeamsDirectoryMatchRunOutcome: readTeamsDirectoryMatchRunOutcomeMock,
  }),
);

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: coreApiClientMock,
}));

const ADA = { id: 'aad-ada', displayName: 'Ada', mail: 'ada@twenty.com' };
const BOB = {
  id: 'aad-bob',
  displayName: 'Bob',
  userPrincipalName: 'bob@twenty.com',
};
const FIRST_PAGE = { value: [ADA, BOB] };

describe('teamsListUnlinkedUsersHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hasRolesPermissionMock.mockResolvedValue(true);
    getTeamsWorkspaceGraphAccessMock.mockResolvedValue({
      success: true,
      accessToken: 'token',
      tenantId: 'tenant-1',
    });
    listLinkedTeamsUserAadObjectIdsMock.mockResolvedValue(new Set());
    readTeamsDirectoryMatchRunOutcomeMock.mockResolvedValue(undefined);
    fetchGraphJsonMock.mockResolvedValue(FIRST_PAGE);
    collectGraphUsersMock.mockResolvedValue({
      users: [ADA, BOB],
      isTruncated: false,
    });
  });

  it('refuses a member without the roles permission', async () => {
    hasRolesPermissionMock.mockResolvedValue(false);

    const result = await teamsListUnlinkedUsersHandler();

    expect(result.success).toBe(false);
    expect(fetchGraphJsonMock).not.toHaveBeenCalled();
    expect(listLinkedTeamsUserAadObjectIdsMock).not.toHaveBeenCalled();
  });

  it('fails when Teams is not connected', async () => {
    getTeamsWorkspaceGraphAccessMock.mockResolvedValue({
      success: false,
      error: 'Microsoft Teams is not connected for this workspace.',
    });

    const result = await teamsListUnlinkedUsersHandler();

    expect(result.success).toBe(false);
    expect(fetchGraphJsonMock).not.toHaveBeenCalled();
  });

  it('checks the permission and the connection in parallel', async () => {
    hasRolesPermissionMock.mockReturnValue(new Promise(() => {}));

    void teamsListUnlinkedUsersHandler();
    await Promise.resolve();

    expect(getTeamsWorkspaceGraphAccessMock).toHaveBeenCalledTimes(1);
    expect(readTeamsDirectoryMatchRunOutcomeMock).toHaveBeenCalledTimes(1);
  });

  it('reads the linked ids and the first directory page in parallel', async () => {
    listLinkedTeamsUserAadObjectIdsMock.mockReturnValue(new Promise(() => {}));

    void teamsListUnlinkedUsersHandler();
    await vi.waitFor(() =>
      expect(listLinkedTeamsUserAadObjectIdsMock).toHaveBeenCalledTimes(1),
    );

    expect(fetchGraphJsonMock).toHaveBeenCalledTimes(1);
    expect(fetchGraphJsonMock).toHaveBeenCalledWith({
      accessToken: 'token',
      url: 'users?$select=id,displayName,mail,userPrincipalName&$top=200',
    });
  });

  it('collects from the prefetched first page, excludes already-linked Entra ids and maps users to options', async () => {
    listLinkedTeamsUserAadObjectIdsMock.mockResolvedValue(new Set(['aad-ada']));
    collectGraphUsersMock.mockResolvedValue({
      users: [BOB],
      isTruncated: true,
    });

    const result = await teamsListUnlinkedUsersHandler();

    expect(result).toEqual({
      success: true,
      hasMore: true,
      hasAutoMatchFailed: false,
      teamsUsers: [
        {
          teamsUserAadObjectId: 'aad-bob',
          displayName: 'Bob',
          email: 'bob@twenty.com',
        },
      ],
    });
    expect(listLinkedTeamsUserAadObjectIdsMock).toHaveBeenCalledWith({
      client: expect.anything(),
      teamsTenantId: 'tenant-1',
    });
    expect(collectGraphUsersMock).toHaveBeenCalledTimes(1);
    expect(collectGraphUsersMock).toHaveBeenCalledWith({
      accessToken: 'token',
      url: 'users?$select=id,displayName,mail,userPrincipalName&$top=200',
      prefetchedFirstPage: FIRST_PAGE,
      shouldCollectUser: expect.any(Function),
      maxUsers: 20,
    });

    const { shouldCollectUser } = collectGraphUsersMock.mock.calls[0][0];

    expect([ADA, BOB].filter(shouldCollectUser)).toEqual([BOB]);
  });

  it('flags a failed last auto-match run', async () => {
    readTeamsDirectoryMatchRunOutcomeMock.mockResolvedValue({
      isSuccessful: false,
      errorMessage: 'graph down',
    });

    const result = await teamsListUnlinkedUsersHandler();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.hasAutoMatchFailed).toBe(true);
    }
  });

  it('fails with a structured error when the directory read throws', async () => {
    fetchGraphJsonMock.mockRejectedValue(new Error('boom'));

    const result = await teamsListUnlinkedUsersHandler();

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe('boom');
    }
  });
});
