import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resolveTeamsSenderWorkspaceMemberId } from 'src/features/chat/logic-functions/utils/resolve-teams-sender-workspace-member-id';

const {
  getTeamsConversationMemberMock,
  findWorkspaceMemberIdByEmailMock,
  findTeamsUserLinkWorkspaceMemberIdMock,
  createTeamsUserLinkMock,
  isTeamsTenantHeldByWorkspaceMock,
} = vi.hoisted(() => ({
  getTeamsConversationMemberMock: vi.fn(),
  findWorkspaceMemberIdByEmailMock: vi.fn(),
  findTeamsUserLinkWorkspaceMemberIdMock: vi.fn(),
  createTeamsUserLinkMock: vi.fn(),
  isTeamsTenantHeldByWorkspaceMock: vi.fn(),
}));

vi.mock(
  'src/features/chat/logic-functions/utils/is-teams-tenant-held-by-workspace',
  () => ({ isTeamsTenantHeldByWorkspace: isTeamsTenantHeldByWorkspaceMock }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/fetch-current-workspace-id-or-throw',
  () => ({ fetchCurrentWorkspaceIdOrThrow: async () => 'workspace-id' }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/get-teams-conversation-member',
  () => ({ getTeamsConversationMember: getTeamsConversationMemberMock }),
);

vi.mock(
  'src/features/chat/logic-functions/data/find-workspace-member-id-by-email',
  () => ({ findWorkspaceMemberIdByEmail: findWorkspaceMemberIdByEmailMock }),
);

vi.mock(
  'src/features/chat/logic-functions/data/find-teams-user-link-workspace-member-id',
  () => ({
    findTeamsUserLinkWorkspaceMemberId: findTeamsUserLinkWorkspaceMemberIdMock,
  }),
);

vi.mock(
  'src/features/chat/logic-functions/data/create-teams-user-link',
  () => ({
    createTeamsUserLink: createTeamsUserLinkMock,
  }),
);

const CLIENT = { query: vi.fn(), mutation: vi.fn() };
const CLAIMED_TENANT_ID = 'claimed-tenant-id';

const resolve = (
  teamsUserAadObjectId?: string,
  conversationType = 'personal',
) =>
  resolveTeamsSenderWorkspaceMemberId({
    client: CLIENT,
    serviceUrl: 'https://smba.trafficmanager.net/amer/',
    conversationId: 'a:personal-conversation',
    conversationType,
    teamsUserId: '29:user-id',
    teamsUserAadObjectId,
    teamsTenantId: CLAIMED_TENANT_ID,
    accessToken: 'connector-access-token',
  });

describe('resolveTeamsSenderWorkspaceMemberId', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findWorkspaceMemberIdByEmailMock.mockResolvedValue('workspace-member-id');
    findTeamsUserLinkWorkspaceMemberIdMock.mockResolvedValue(undefined);
    createTeamsUserLinkMock.mockResolvedValue(undefined);
    isTeamsTenantHeldByWorkspaceMock.mockResolvedValue(false);
  });

  it('should resolve a manual link from the activity object id without reading the roster or the email', async () => {
    findTeamsUserLinkWorkspaceMemberIdMock.mockResolvedValue(
      'linked-workspace-member-id',
    );

    expect(await resolve('aad-object-id')).toBe('linked-workspace-member-id');
    expect(findTeamsUserLinkWorkspaceMemberIdMock).toHaveBeenCalledWith({
      client: CLIENT,
      teamsTenantId: CLAIMED_TENANT_ID,
      teamsUserAadObjectId: 'aad-object-id',
    });
    expect(getTeamsConversationMemberMock).not.toHaveBeenCalled();
    expect(findWorkspaceMemberIdByEmailMock).not.toHaveBeenCalled();
    expect(createTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it('should save a link when the sender is matched on email', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      name: 'Jane Doe',
      tenantId: CLAIMED_TENANT_ID,
      email: 'jane@acme.com',
    });

    expect(await resolve('aad-object-id')).toBe('workspace-member-id');
    expect(createTeamsUserLinkMock).toHaveBeenCalledWith({
      client: CLIENT,
      name: 'Jane Doe',
      email: 'jane@acme.com',
      teamsTenantId: CLAIMED_TENANT_ID,
      teamsUserAadObjectId: 'aad-object-id',
      workspaceMemberId: 'workspace-member-id',
      source: 'AUTO',
      personalServiceUrl: 'https://smba.trafficmanager.net/amer',
      personalConversationId: 'a:personal-conversation',
    });
  });

  it('should not save a channel conversation as the personal reference of a new link', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      name: 'Jane Doe',
      tenantId: CLAIMED_TENANT_ID,
      email: 'jane@acme.com',
    });

    await resolve('aad-object-id', 'channel');

    expect(createTeamsUserLinkMock).toHaveBeenCalledExactlyOnceWith({
      client: CLIENT,
      name: 'Jane Doe',
      email: 'jane@acme.com',
      teamsTenantId: CLAIMED_TENANT_ID,
      teamsUserAadObjectId: 'aad-object-id',
      workspaceMemberId: 'workspace-member-id',
      source: 'AUTO',
    });
  });

  it('should still answer when saving the link fails', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: CLAIMED_TENANT_ID,
      email: 'jane@acme.com',
    });
    createTeamsUserLinkMock.mockRejectedValue(new Error('duplicate link'));
    const consoleWarnSpy = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined);

    expect(await resolve('aad-object-id')).toBe('workspace-member-id');
    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);

    consoleWarnSpy.mockRestore();
  });

  it('should match the sender to a workspace member by email', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: CLAIMED_TENANT_ID,
      email: 'jane@acme.com',
      userPrincipalName: 'jane.doe@acme.onmicrosoft.com',
    });

    expect(await resolve()).toBe('workspace-member-id');
    expect(getTeamsConversationMemberMock).toHaveBeenCalledWith({
      serviceUrl: 'https://smba.trafficmanager.net/amer/',
      conversationId: 'a:personal-conversation',
      memberId: '29:user-id',
      accessToken: 'connector-access-token',
    });
    expect(findWorkspaceMemberIdByEmailMock).toHaveBeenCalledWith({
      client: CLIENT,
      email: 'jane@acme.com',
    });
  });

  it('should fall back to the user principal name when Teams returns no email', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: CLAIMED_TENANT_ID,
      userPrincipalName: 'jane@acme.com',
    });

    expect(await resolve()).toBe('workspace-member-id');
    expect(findWorkspaceMemberIdByEmailMock).toHaveBeenCalledWith({
      client: CLIENT,
      email: 'jane@acme.com',
    });
  });

  it('should not look up a member when the sender has no email at all', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: CLAIMED_TENANT_ID,
    });

    expect(await resolve()).toBeUndefined();
    expect(findWorkspaceMemberIdByEmailMock).not.toHaveBeenCalled();
  });

  it('should resolve an external shared channel sender from a link in their own connected tenant', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: 'external-tenant-id',
      email: 'jane@contoso.com',
    });
    isTeamsTenantHeldByWorkspaceMock.mockResolvedValue(true);
    findTeamsUserLinkWorkspaceMemberIdMock.mockImplementation(
      async ({ teamsTenantId }: { teamsTenantId: string }) =>
        teamsTenantId === 'external-tenant-id'
          ? 'linked-workspace-member-id'
          : undefined,
    );

    expect(await resolve('aad-object-id', 'channel')).toBe(
      'linked-workspace-member-id',
    );
    expect(isTeamsTenantHeldByWorkspaceMock).toHaveBeenCalledWith({
      tenantId: 'external-tenant-id',
      workspaceId: 'workspace-id',
    });
    expect(findWorkspaceMemberIdByEmailMock).not.toHaveBeenCalled();
  });

  it('should match an external shared channel sender by email and link them under their own tenant', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      name: 'Jane Doe',
      tenantId: 'external-tenant-id',
      email: 'jane@contoso.com',
    });
    isTeamsTenantHeldByWorkspaceMock.mockResolvedValue(true);

    expect(await resolve('aad-object-id', 'channel')).toBe(
      'workspace-member-id',
    );
    expect(createTeamsUserLinkMock).toHaveBeenCalledExactlyOnceWith({
      client: CLIENT,
      name: 'Jane Doe',
      email: 'jane@contoso.com',
      teamsTenantId: 'external-tenant-id',
      teamsUserAadObjectId: 'aad-object-id',
      workspaceMemberId: 'workspace-member-id',
      source: 'AUTO',
    });
  });

  it('should refuse an external shared channel sender whose tenant is not connected to the workspace', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: 'external-tenant-id',
      email: 'jane@contoso.com',
    });
    findTeamsUserLinkWorkspaceMemberIdMock.mockImplementation(
      async ({ teamsTenantId }: { teamsTenantId: string }) =>
        teamsTenantId === 'external-tenant-id'
          ? 'linked-workspace-member-id'
          : undefined,
    );

    expect(await resolve('aad-object-id', 'channel')).toBeUndefined();
    expect(isTeamsTenantHeldByWorkspaceMock).toHaveBeenCalledWith({
      tenantId: 'external-tenant-id',
      workspaceId: 'workspace-id',
    });
    expect(findTeamsUserLinkWorkspaceMemberIdMock).toHaveBeenCalledTimes(1);
    expect(findWorkspaceMemberIdByEmailMock).not.toHaveBeenCalled();
    expect(createTeamsUserLinkMock).not.toHaveBeenCalled();
  });

  it('should not check tenant ownership for a sender of the claimed tenant', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: CLAIMED_TENANT_ID,
      email: 'jane@acme.com',
    });

    expect(await resolve('aad-object-id')).toBe('workspace-member-id');
    expect(isTeamsTenantHeldByWorkspaceMock).not.toHaveBeenCalled();
    expect(findTeamsUserLinkWorkspaceMemberIdMock).toHaveBeenCalledTimes(1);
  });

  it('should not trust an email asserted by a tenant other than the claimed one', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      tenantId: 'other-tenant-id',
      email: 'jane@acme.com',
    });

    expect(await resolve()).toBeUndefined();
    expect(findWorkspaceMemberIdByEmailMock).not.toHaveBeenCalled();
  });

  it('should not trust an email when Teams does not report the sender tenant', async () => {
    getTeamsConversationMemberMock.mockResolvedValue({
      id: '29:user-id',
      email: 'jane@acme.com',
    });

    expect(await resolve()).toBeUndefined();
    expect(findWorkspaceMemberIdByEmailMock).not.toHaveBeenCalled();
  });
});
