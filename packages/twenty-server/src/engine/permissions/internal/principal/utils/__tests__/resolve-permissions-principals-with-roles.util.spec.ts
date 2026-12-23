import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { getPermissionsPrincipalsShareKeys } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-share-keys.util';
import {
  type PermissionsPrincipalsRoleMaps,
  resolvePermissionsPrincipalsWithRoles,
} from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';

const roleMaps: PermissionsPrincipalsRoleMaps = {
  userWorkspaceRoleMap: {},
  apiKeyRoleMap: { 'api-key-id': 'main-role' },
  flatRoleTargetByAgentIdMaps: {
    'step-agent': { roleId: 'step-agent-role' },
    'outer-agent': { roleId: 'outer-agent-role' },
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
  flatRoleTargetByApplicationIdMaps: {},
  workspaceCustomApplicationId: 'custom-application-id',
};

const WORKFLOW_FLAT_ROLE_TARGET: FlatRoleTarget = {
  id: 'workflow-role-target-id',
  universalIdentifier: 'workflow-role-target',
  workspaceId: 'workspace-id',
  applicationId: 'custom-application-id',
  applicationUniversalIdentifier: 'custom-application',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  isSystemSideEffect: false,
  roleId: 'workflow-role',
  roleUniversalIdentifier: 'workflow-role',
  workflowId: 'workflow-with-role',
  workflowUniversalIdentifier: 'workflow-with-role',
  userWorkspaceId: null,
  apiKeyId: null,
  agentId: null,
  agentUniversalIdentifier: null,
  webhookId: null,
  webhookUniversalIdentifier: null,
  targetApplicationId: null,
  targetApplicationUniversalIdentifier: null,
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
        flatRoleTargetMaps: addFlatEntityToFlatEntityMapsOrThrow({
          flatEntity: WORKFLOW_FLAT_ROLE_TARGET,
          flatEntityMaps: createEmptyFlatEntityMaps(),
        }),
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
