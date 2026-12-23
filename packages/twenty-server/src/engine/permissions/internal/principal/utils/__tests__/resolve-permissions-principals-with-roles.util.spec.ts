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
    workflowId: { 'workflow-with-role': ['workflow-role'] },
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
    { type: 'apiKey', apiKeyId: 'revoked-api-key' },
    { type: 'workflow', workflowId: 'workflow-without-role' },
  ])('denies everything once an inherited $type has no role', (limit) => {
    expect(resolve([limit])).toBeUndefined();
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
