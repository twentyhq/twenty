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
const CY = { id: 'aad-cy', displayName: 'Cy', mail: 'cy@twenty.com' };
const NEXT_PAGE_URL = 'https://graph.microsoft.com/v1.0/users?$skiptoken=2';

const buildGraphUsers = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `aad-${index}`,
    displayName: `User ${index}`,
    mail: `user${index}@twenty.com`,
  }));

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
    fetchGraphJsonMock.mockResolvedValue({ value: [ADA, BOB] });
    collectGraphUsersMock.mockResolvedValue({ users: [], isTruncated: false });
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

    expect(getTeamsWorkspaceGraphAccessMock).toHaveBeenCalled();
  });

  it('reads the linked ids and the first directory page in parallel', async () => {
    listLinkedTeamsUserAadObjectIdsMock.mockReturnValue(new Promise(() => {}));

    void teamsListUnlinkedUsersHandler();
    await vi.waitFor(() =>
      expect(listLinkedTeamsUserAadObjectIdsMock).toHaveBeenCalled(),
    );

    expect(fetchGraphJsonMock).toHaveBeenCalledWith({
      accessToken: 'token',
      url: 'users?$select=id,displayName,mail,userPrincipalName&$top=200',
    });
  });

  it('maps first-page users to options and excludes already-linked Entra ids', async () => {
    listLinkedTeamsUserAadObjectIdsMock.mockResolvedValue(new Set(['aad-ada']));
    fetchGraphJsonMock.mockResolvedValue({ value: [ADA, BOB, BOB] });

    const result = await teamsListUnlinkedUsersHandler();

    expect(result).toEqual({
      success: true,
      hasMore: false,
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
    expect(collectGraphUsersMock).not.toHaveBeenCalled();
  });

  it('stops at the first page when it already fills the result', async () => {
    fetchGraphJsonMock.mockResolvedValue({
      value: buildGraphUsers(25),
      '@odata.nextLink': NEXT_PAGE_URL,
    });

    const result = await teamsListUnlinkedUsersHandler();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.teamsUsers).toHaveLength(20);
      expect(result.hasMore).toBe(true);
    }
    expect(collectGraphUsersMock).not.toHaveBeenCalled();
  });

  it('collects the remaining pages with the linked ids and first-page users excluded', async () => {
    listLinkedTeamsUserAadObjectIdsMock.mockResolvedValue(new Set(['aad-ada']));
    fetchGraphJsonMock.mockResolvedValue({
      value: [ADA, BOB],
      '@odata.nextLink': NEXT_PAGE_URL,
    });
    collectGraphUsersMock.mockResolvedValue({ users: [CY], isTruncated: true });

    const result = await teamsListUnlinkedUsersHandler();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(
        result.teamsUsers.map(
          ({ teamsUserAadObjectId }) => teamsUserAadObjectId,
        ),
      ).toEqual(['aad-bob', 'aad-cy']);
      expect(result.hasMore).toBe(true);
    }
    expect(collectGraphUsersMock).toHaveBeenCalledWith({
      accessToken: 'token',
      url: NEXT_PAGE_URL,
      shouldCollectUser: expect.any(Function),
      maxUsers: 19,
      maxPages: 4,
    });

    const { shouldCollectUser } = collectGraphUsersMock.mock.calls[0][0];

    expect([ADA, BOB, CY].filter(shouldCollectUser)).toEqual([CY]);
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
