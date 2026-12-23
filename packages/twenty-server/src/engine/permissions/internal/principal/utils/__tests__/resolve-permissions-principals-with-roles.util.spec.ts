import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { getPermissionsPrincipalsShareKeys } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-share-keys.util';
import {
  type PermissionsPrincipalsRoleMaps,
  resolvePermissionsPrincipalsWithRoles,
} from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { type InheritedLimit } from 'src/engine/permissions/principal/types/inherited-limit.type';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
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

const buildScope = (canAccessAllTools: boolean): RuntimeLimitingRole => ({
  scope: { canAccessAllTools },
  recordsPermissions: NO_ROLE_RECORDS_PERMISSIONS,
  roleAccess: { ...MISSING_ROLE_ACCESS, source: 'runScope' },
});

const resolve = ({
  inheritedLimits,
  runtimeLimitingRole,
}: {
  inheritedLimits: InheritedLimit[];
  runtimeLimitingRole?: RuntimeLimitingRole;
}) =>
  resolvePermissionsPrincipalsWithRoles({
    authContext: {
      type: 'apiKey',
      workspace: { id: 'workspace-id' },
      apiKey: { id: 'api-key-id' },
      agentId: 'step-agent',
      runtimeLimitingRole,
      inheritedLimits,
    },
    roleMaps,
  });

describe('resolvePermissionsPrincipalsWithRoles with inherited limits', () => {
  it('limits by the inherited agent and application on top of the acting agent', () => {
    const principals = resolve({
      inheritedLimits: [
        { type: 'agent', agentId: 'outer-agent' },
        { type: 'application', applicationId: 'oauth-client' },
      ],
    });

    expect(getPermissionsPrincipalsLimitingRoleIds(principals!)).toEqual([
      'step-agent-role',
      'outer-agent-role',
      'oauth-client-role',
    ]);
  });

  it('does not open records shared with the role of an inherited limit', () => {
    const principals = resolve({
      inheritedLimits: [{ type: 'agent', agentId: 'outer-agent' }],
    });

    expect(getPermissionsPrincipalsShareKeys(principals!)).not.toContain(
      'outer-agent-role',
    );
  });

  it('keeps an inherited scope next to the scope of the step', () => {
    const stepScope = buildScope(true);
    const outerScope = buildScope(false);

    expect(
      resolve({
        runtimeLimitingRole: stepScope,
        inheritedLimits: [{ type: 'scope', runtimeLimitingRole: outerScope }],
      })?.runtimeLimitingRoles,
    ).toEqual([stepScope, outerScope]);
  });

  it.each<InheritedLimit>([
    { type: 'agent', agentId: 'agent-without-role' },
    { type: 'application', applicationId: 'uninstalled-oauth-client' },
  ])('denies everything once an inherited $type has no role', (limit) => {
    expect(resolve({ inheritedLimits: [limit] })).toBeUndefined();
  });
});
