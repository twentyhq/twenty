import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { getPermissionsPrincipalsShareKeys } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-share-keys.util';
import {
  type PermissionsPrincipalsRoleMaps,
  resolvePermissionsPrincipalsWithRoles,
} from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';

const roleMaps: PermissionsPrincipalsRoleMaps = {
  roleIdsByTarget: {
    ...createEmptyRoleIdsByTarget(),
    apiKeyId: { 'api-key-id': ['main-role'] },
    agentId: {
      'step-agent': ['step-agent-role'],
      'outer-agent': ['outer-agent-role'],
    },
  },
  flatApplicationMaps: {
    byId: {
      'oauth-client': {
        id: 'oauth-client',
        requestedRoleId: 'oauth-client-role',
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        deletedAt: null,
      },
      'uninstalled-oauth-client': {
        id: 'uninstalled-oauth-client',
        requestedRoleId: 'oauth-client-role',
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        deletedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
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
  it('limits by the inherited agent and application on top of the acting agent', () => {
    const principals = resolve([
      { type: 'agent', agentId: 'outer-agent' },
      { type: 'application', applicationId: 'oauth-client' },
    ]);

    expect(getPermissionsPrincipalsLimitingRoleIds(principals!)).toEqual([
      'step-agent-role',
      'outer-agent-role',
      'oauth-client-role',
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
  ])('denies everything once an inherited $type has no role', (limit) => {
    expect(resolve([limit])).toBeUndefined();
  });
});

describe('resolvePermissionsPrincipalsWithRoles for an OAuth client an admin limited', () => {
  const resolveMember = ({
    limitingRoleId,
    requestedRoleId = null,
    applicationId = 'client',
    limits,
  }: {
    limitingRoleId?: string;
    requestedRoleId?: string | null;
    applicationId?: string;
    limits?: AccessLimit[];
  }) =>
    resolvePermissionsPrincipalsWithRoles({
      authContext: {
        type: 'user',
        workspace: { id: 'workspace-id' },
        userWorkspaceId: 'user-workspace-id',
        workspaceMemberId: 'workspace-member-id',
        application: { id: applicationId },
        limits,
      },
      roleMaps: {
        ...roleMaps,
        roleIdsByTarget: {
          ...createEmptyRoleIdsByTarget(),
          userWorkspaceId: { 'user-workspace-id': ['member-role'] },
          targetApplicationId: {
            ...(limitingRoleId ? { client: [limitingRoleId] } : {}),
            app: ['app-grant-role'],
          },
        },
        flatApplicationMaps: {
          byId: {
            client: {
              id: 'client',
              requestedRoleId,
              sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
              deletedAt: null,
            },
            app: {
              id: 'app',
              requestedRoleId: 'app-requested-role',
              sourceType: ApplicationRegistrationSourceType.NPM,
              deletedAt: null,
            },
          },
        },
      },
      runtimeLimitingRoles: [],
    })!;

  it('limits the member without giving them anything shared with that role', () => {
    const principals = resolveMember({ limitingRoleId: 'limiting-role' });

    expect(principals.mainPrincipal.roleIds).toEqual(['member-role']);
    expect(getPermissionsPrincipalsLimitingRoleIds(principals)).toEqual([
      'limiting-role',
    ]);
    expect(getPermissionsPrincipalsShareKeys(principals)).toEqual([
      'workspace-member-id',
      'member-role',
    ]);
  });

  it('adds up with the role a client has of its own', () => {
    expect(
      getPermissionsPrincipalsLimitingRoleIds(
        resolveMember({
          limitingRoleId: 'limiting-role',
          requestedRoleId: 'client-role',
        }),
      ),
    ).toEqual(['limiting-role', 'client-role']);
  });

  it('acts with the full rights of the member without a limit', () => {
    expect(getPermissionsPrincipalsLimitingRoleIds(resolveMember({}))).toEqual(
      [],
    );
  });

  it.each([
    { limitingRoleId: 'limiting-role', expected: ['limiting-role'] },
    { limitingRoleId: undefined, expected: [] },
  ])(
    'follows the current limit in work the client started: $expected',
    ({ limitingRoleId, expected }) => {
      const principals = resolveMember({
        limitingRoleId,
        applicationId: 'app',
        limits: [{ type: 'application', applicationId: 'client' }],
      });

      expect(getPermissionsPrincipalsLimitingRoleIds(principals)).toEqual([
        ...expected,
        'app-grant-role',
      ]);
    },
  );

  it('keeps the grant of an app that ships code as the role it acts with', () => {
    const principals = resolveMember({ applicationId: 'app' });

    expect(principals.applicationPrincipal).toMatchObject({
      roleId: 'app-grant-role',
    });
    expect(principals.inheritedLimitingRoleIds).toBeUndefined();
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
        application: { id: 'oauth-client' },
        workflowId,
        agentId,
      },
      roleMaps: {
        ...roleMaps,
        roleIdsByTarget: {
          ...roleMaps.roleIdsByTarget,
          workflowId: { 'workflow-with-role': ['workflow-role'] },
        },
      },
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
