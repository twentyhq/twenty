import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { getPermissionsPrincipalsShareKeys } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-share-keys.util';
import {
  type PermissionsPrincipalsRoleMaps,
  resolvePermissionsPrincipalsWithRoles,
} from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';

const ACTIVE_API_KEY = {
  revokedAt: null,
  expiresAt: '2999-01-01T00:00:00.000Z',
};

const roleMaps: PermissionsPrincipalsRoleMaps = {
  roleIdsByTarget: {
    ...createEmptyRoleIdsByTarget(),
    apiKeyId: {
      'api-key-id': ['main-role'],
      'revoked-api-key': ['main-role'],
      'expired-api-key': ['main-role'],
    },
    workflowId: { 'workflow-with-role': ['workflow-role'] },
    agentId: {
      'step-agent': ['step-agent-role'],
      'outer-agent': ['outer-agent-role'],
    },
    targetApplicationId: {
      'installed-application': ['installed-application-role'],
      'oauth-client': ['oauth-client-role'],
      'oauth-client-with-request': ['own-role'],
    },
    userWorkspaceId: { 'user-workspace-id': ['member-role'] },
  },
  flatApplicationMaps: {
    byId: {
      'installed-application': {
        id: 'installed-application',
        requestedRoleId: 'requested-role',
        sourceType: ApplicationRegistrationSourceType.NPM,
        deletedAt: null,
      },
      'oauth-client': {
        id: 'oauth-client',
        requestedRoleId: null,
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        deletedAt: null,
      },
      'oauth-client-without-role': {
        id: 'oauth-client-without-role',
        requestedRoleId: null,
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        deletedAt: null,
      },
      'oauth-client-with-request': {
        id: 'oauth-client-with-request',
        requestedRoleId: 'requested-role',
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        deletedAt: null,
      },
      'uninstalled-oauth-client': {
        id: 'uninstalled-oauth-client',
        requestedRoleId: null,
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        deletedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    },
  },
  apiKeyMap: {
    'api-key-id': ACTIVE_API_KEY,
    'api-key-without-role': ACTIVE_API_KEY,
    'revoked-api-key': {
      ...ACTIVE_API_KEY,
      revokedAt: '2026-01-01T00:00:00.000Z',
    },
    'expired-api-key': {
      ...ACTIVE_API_KEY,
      expiresAt: '2026-01-01T00:00:00.000Z',
    },
  },
  workspaceCustomApplicationId: 'custom-application-id',
};

const resolve = (limits: AccessLimit[]) =>
  resolvePermissionsPrincipalsWithRoles({
    authContext: {
      type: 'apiKey',
      workspace: { id: 'workspace-id' },
      apiKey: { id: 'api-key-id' },
      agentId: 'step-agent',
      limits,
    },
    roleMaps,
    runtimeLimitingRoles: [],
  });

describe('resolvePermissionsPrincipalsWithRoles with limits', () => {
  it('limits by every inherited role on top of the acting agent', () => {
    const principals = resolve([
      { type: 'agent', agentId: 'outer-agent' },
      { type: 'application', applicationId: 'oauth-client' },
      { type: 'apiKey', apiKeyId: 'api-key-id' },
      { type: 'workflow', workflowId: 'workflow-with-role' },
    ]);

    expect(getPermissionsPrincipalsLimitingRoleIds(principals!)).toEqual([
      'step-agent-role',
      'outer-agent-role',
      'oauth-client-role',
      'main-role',
      'workflow-role',
    ]);
  });

  it('does not open records shared with the role of an inherited limit', () => {
    const principals = resolve([{ type: 'agent', agentId: 'outer-agent' }]);

    expect(getPermissionsPrincipalsShareKeys(principals!)).not.toContain(
      'outer-agent-role',
    );
  });

  it.each<AccessLimit>([
    { type: 'agent', agentId: 'agent-without-role' },
    { type: 'application', applicationId: 'uninstalled-oauth-client' },
    { type: 'apiKey', apiKeyId: 'api-key-without-role' },
    { type: 'workflow', workflowId: 'workflow-without-role' },
  ])('denies everything once an inherited $type has no role', (limit) => {
    expect(resolve([limit])).toBeUndefined();
  });

  it.each(['revoked-api-key', 'expired-api-key', 'deleted-api-key'])(
    'denies everything once the key it inherits is gone (%s)',
    (apiKeyId) => {
      expect(resolve([{ type: 'apiKey', apiKeyId }])).toBeUndefined();
    },
  );

  it('adds no limit for an OAuth client that has no role yet', () => {
    const principals = resolve([
      { type: 'application', applicationId: 'oauth-client-without-role' },
    ]);

    expect(getPermissionsPrincipalsLimitingRoleIds(principals!)).toEqual([
      'step-agent-role',
    ]);
  });
});

describe('resolvePermissionsPrincipalsWithRoles for an OAuth client', () => {
  const resolveMember = (applicationId: string) =>
    resolvePermissionsPrincipalsWithRoles({
      authContext: {
        type: 'user',
        workspace: { id: 'workspace-id' },
        userWorkspaceId: 'user-workspace-id',
        workspaceMemberId: 'workspace-member-id',
        application: { id: applicationId },
      },
      roleMaps,
      runtimeLimitingRoles: [],
    });

  it.each([
    { applicationId: 'oauth-client', roleId: 'oauth-client-role' },
    { applicationId: 'oauth-client-without-role', roleId: undefined },
  ])(
    'acts for its member within the role $roleId',
    ({ applicationId, roleId }) => {
      expect(resolveMember(applicationId)).toMatchObject({
        mainPrincipal: { type: 'workspaceMember', roleIds: ['member-role'] },
        applicationPrincipal: { type: 'application', applicationId, roleId },
      });
    },
  );

  it('is limited by the role it requests on top of its own', () => {
    const principals = resolveMember('oauth-client-with-request');

    expect(principals?.applicationPrincipal).toMatchObject({
      roleId: 'own-role',
    });
    expect(getPermissionsPrincipalsLimitingRoleIds(principals!)).toContain(
      'requested-role',
    );
    expect(
      getPermissionsPrincipalsLimitingRoleIds(
        resolve([
          { type: 'application', applicationId: 'oauth-client-with-request' },
        ])!,
      ),
    ).toEqual(['step-agent-role', 'own-role', 'requested-role']);
  });

  it.each([
    { name: 'alone' },
    { name: 'through an agent', agentId: 'step-agent' },
    { name: 'through a workflow', workflowId: 'workflow-with-role' },
  ])('has no rights without a member, $name', ({ agentId, workflowId }) => {
    expect(
      resolvePermissionsPrincipalsWithRoles({
        authContext: {
          type: 'application',
          workspace: { id: 'workspace-id' },
          application: { id: 'oauth-client' },
          agentId,
          workflowId,
        },
        roleMaps: {
          ...roleMaps,
          roleIdsByTarget: {
            ...roleMaps.roleIdsByTarget,
            workflowId: { 'workflow-with-role': ['workflow-role'] },
          },
        },
        runtimeLimitingRoles: [],
      }),
    ).toBeUndefined();
  });
});

describe('resolvePermissionsPrincipalsWithRoles for a workflow running with its own role', () => {
  const resolveWorkflow = ({
    workflowId,
    agentId,
  }: {
    workflowId: string;
    agentId?: string;
  }) =>
    resolvePermissionsPrincipalsWithRoles({
      authContext: {
        type: 'application',
        workspace: { id: 'workspace-id' },
        application: { id: 'installed-application' },
        workflowId,
        agentId,
      },
      roleMaps,
      runtimeLimitingRoles: [],
    });

  it('acts with the role of the workflow', () => {
    expect(
      resolveWorkflow({ workflowId: 'workflow-with-role' })?.mainPrincipal,
    ).toEqual({
      type: 'workflow',
      workflowId: 'workflow-with-role',
      roleIds: ['workflow-role'],
    });
  });

  it('keeps the role of the workflow when one of its agents acts, and limits it by the agent', () => {
    const principals = resolveWorkflow({
      workflowId: 'workflow-with-role',
      agentId: 'step-agent',
    });

    expect(principals?.mainPrincipal.roleIds).toEqual(['workflow-role']);
    expect(principals?.limitingPrincipal?.roleId).toBe('step-agent-role');
  });

  it('denies everything when the workflow has no role', () => {
    expect(
      resolveWorkflow({ workflowId: 'workflow-without-role' }),
    ).toBeUndefined();
  });
});
