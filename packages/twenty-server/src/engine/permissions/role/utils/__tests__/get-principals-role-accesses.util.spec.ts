import {
  isApplicationAuthorizedByRoleAccess,
  type RoleAccess,
} from 'twenty-shared/application';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { getPrincipalsRoleAccesses } from 'src/engine/permissions/role/utils/get-principals-role-accesses.util';
import { isGrantedToCaller } from 'src/engine/permissions/role/utils/is-granted-to-caller.util';

const GRANTING: RoleAccess = {
  ...MISSING_ROLE_ACCESS,
  canAccessAllTools: true,
};
const DENYING: RoleAccess = MISSING_ROLE_ACCESS;

const rolesAccess = {
  'member-role': GRANTING,
  'all-applications-role': {
    ...GRANTING,
    canAccessAllApplications: true,
    applicationAccessByUniversalIdentifier: {
      application: {
        canAccessApplication: true,
        canAccessAllPermissionFlags: true,
      },
      'other-application': {
        canAccessApplication: true,
        canAccessAllPermissionFlags: true,
      },
    },
  },
  'agent-role': DENYING,
  'application-role': DENYING,
  'guest-role': DENYING,
  'base-access-role': MISSING_ROLE_ACCESS,
};

const buildPrincipals = (
  overrides: Partial<PermissionsPrincipalsWithRolesContext> = {},
): PermissionsPrincipalsWithRolesContext => ({
  workspaceId: 'workspace-id',
  mainPrincipal: {
    type: 'workspaceMember',
    workspaceMemberId: 'workspace-member-id',
    roleIds: ['member-role'],
  } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
  applicationPrincipal: { type: 'customApplication' },
  ...overrides,
});

const flatApplicationMaps = {
  byId: {
    'application-id': { universalIdentifier: 'application' },
    'other-application-id': { universalIdentifier: 'other-application' },
    'exa-application-id': { universalIdentifier: 'exa' },
  },
} as unknown as Pick<FlatApplicationCacheMaps, 'byId'>;

const getCallerRoleAccesses = (
  principals: PermissionsPrincipalsWithRolesContext | undefined,
) =>
  getPrincipalsRoleAccesses({ principals, rolesAccess, flatApplicationMaps });

const isGranted = (
  principals: PermissionsPrincipalsWithRolesContext | undefined,
) =>
  isGrantedToCaller({
    callerRoleAccesses: getCallerRoleAccesses(principals),
    isGrantedByRoleAccess: (roleAccess) => roleAccess.canAccessAllTools,
  });

// what a resource of the given application requires: that application, its flags included
const isApplicationGranted = (
  principals: PermissionsPrincipalsWithRolesContext,
  applicationUniversalIdentifier: string,
) =>
  isGrantedToCaller({
    callerRoleAccesses: getCallerRoleAccesses(principals),
    isGrantedByRoleAccess: (roleAccess) => {
      const applicationAccess =
        roleAccess.applicationAccessByUniversalIdentifier[
          applicationUniversalIdentifier
        ];

      return (
        applicationAccess?.canAccessApplication === true &&
        applicationAccess.canAccessAllPermissionFlags
      );
    },
  });

describe('getPrincipalsRoleAccesses with isGrantedToCaller', () => {
  it('refuses an application to a member whose role withholds it, even with a base-access role', () => {
    expect(
      isGrantedToCaller({
        callerRoleAccesses: getPrincipalsRoleAccesses({
          principals: buildPrincipals({
            mainPrincipal: {
              type: 'workspaceMember',
              workspaceMemberId: 'workspace-member-id',
              roleIds: ['guest-role', 'base-access-role'],
            } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
          }),
          rolesAccess,
          flatApplicationMaps,
        }),
        isGrantedByRoleAccess: (roleAccess) =>
          isApplicationAuthorizedByRoleAccess({
            roleAccess,
            applicationUniversalIdentifier: 'exa',
          }),
      }),
    ).toBe(false);
  });

  it("checks the member's own roles when a front component calls its application's function", () => {
    const isExaFunctionGranted = (memberRoleIds: string[]) =>
      isGrantedToCaller({
        callerRoleAccesses: getPrincipalsRoleAccesses({
          principals: buildPrincipals({
            mainPrincipal: {
              type: 'workspaceMember',
              workspaceMemberId: 'workspace-member-id',
              roleIds: memberRoleIds,
            } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
            applicationPrincipal: {
              type: 'application',
              applicationId: 'exa-application-id',
              roleId: 'application-role',
            },
          }),
          rolesAccess: {
            ...rolesAccess,
            'all-apps-role': {
              ...MISSING_ROLE_ACCESS,
              canAccessAllApplications: true,
            },
          },
          flatApplicationMaps,
        }),
        isGrantedByRoleAccess: (roleAccess) =>
          isApplicationAuthorizedByRoleAccess({
            roleAccess,
            applicationUniversalIdentifier: 'exa',
          }),
      });

    expect(isExaFunctionGranted(['guest-role'])).toBe(false);
    expect(isExaFunctionGranted(['all-apps-role'])).toBe(true);
  });

  it('grants what a main role grants', () => {
    expect(isGranted(buildPrincipals())).toBe(true);
  });

  it('grants nothing to principals holding no role', () => {
    expect(isGranted(undefined)).toBe(false);
  });

  it('reads a role missing from the cache as granting nothing', () => {
    expect(
      isGranted(
        buildPrincipals({
          mainPrincipal: {
            type: 'workspaceMember',
            workspaceMemberId: 'workspace-member-id',
            roleIds: ['deleted-role'],
          } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
        }),
      ),
    ).toBe(false);
  });

  it('lets the role of an agent limit its caller', () => {
    expect(
      isGranted(
        buildPrincipals({
          limitingPrincipal: {
            type: 'agent',
            agentId: 'agent-id',
            roleId: 'agent-role',
          } as PermissionsPrincipalsWithRolesContext['limitingPrincipal'],
        }),
      ),
    ).toBe(false);
  });

  it('lets a run scope limit its caller', () => {
    expect(
      isGranted(
        buildPrincipals({
          runtimeLimitingRoles: [
            { roleAccess: DENYING } as RuntimeLimitingRole,
          ],
        }),
      ),
    ).toBe(false);
  });

  it('lets every run scope limit its caller', () => {
    expect(
      isGranted(
        buildPrincipals({
          runtimeLimitingRoles: [
            { roleAccess: { ...DENYING, canAccessAllTools: true } },
            { roleAccess: DENYING },
          ] as RuntimeLimitingRole[],
        }),
      ),
    ).toBe(false);
  });

  it('lets the role of an agent or application the run inherits limit its caller', () => {
    expect(
      isGranted(buildPrincipals({ inheritedLimitingRoleIds: ['agent-role'] })),
    ).toBe(false);
  });

  it('lets the role of the application a caller acts through limit everything but that application', () => {
    const principals = buildPrincipals({
      mainPrincipal: {
        type: 'workspaceMember',
        workspaceMemberId: 'workspace-member-id',
        roleIds: ['all-applications-role'],
      } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
      applicationPrincipal: {
        type: 'application',
        applicationId: 'application-id',
        roleId: 'application-role',
      },
    });

    expect(isGranted(principals)).toBe(false);
    expect(isApplicationGranted(principals, 'other-application')).toBe(false);
    expect(isApplicationGranted(principals, 'application')).toBe(true);
  });

  it('does not limit a caller whose own roles include the application role', () => {
    expect(
      isGranted(
        buildPrincipals({
          mainPrincipal: {
            type: 'workspaceMember',
            workspaceMemberId: 'workspace-member-id',
            roleIds: ['member-role', 'application-role'],
          } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
          applicationPrincipal: {
            type: 'application',
            applicationId: 'application-id',
            roleId: 'application-role',
          },
        }),
      ),
    ).toBe(true);
  });

  it("lets an application's own token reach that application's resources only", () => {
    const principals = buildPrincipals({
      mainPrincipal: {
        type: 'application',
        applicationId: 'application-id',
        roleIds: ['application-role'],
      } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
      applicationPrincipal: {
        type: 'application',
        applicationId: 'application-id',
        roleId: 'application-role',
      },
    });

    expect(isApplicationGranted(principals, 'application')).toBe(true);
    expect(isApplicationGranted(principals, 'other-application')).toBe(false);
    expect(isGranted(principals)).toBe(false);
  });

  it("lets an agent's role limit even its application's own resources", () => {
    expect(
      isApplicationGranted(
        buildPrincipals({
          mainPrincipal: {
            type: 'application',
            applicationId: 'application-id',
            roleIds: ['application-role'],
          } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
          applicationPrincipal: {
            type: 'application',
            applicationId: 'application-id',
            roleId: 'application-role',
          },
          limitingPrincipal: {
            type: 'agent',
            agentId: 'agent-id',
            roleId: 'agent-role',
          } as PermissionsPrincipalsWithRolesContext['limitingPrincipal'],
        }),
        'application',
      ),
    ).toBe(false);
  });

  it('checks an agent acting through the token of its application', () => {
    expect(
      isApplicationGranted(
        buildPrincipals({
          mainPrincipal: {
            type: 'agent',
            agentId: 'agent-id',
            roleIds: ['agent-role'],
          } as PermissionsPrincipalsWithRolesContext['mainPrincipal'],
          applicationPrincipal: {
            type: 'application',
            applicationId: 'application-id',
            roleId: 'application-role',
          },
        }),
        'application',
      ),
    ).toBe(false);
  });

  it('grants everything to the system', () => {
    expect(
      isGrantedToCaller({
        callerRoleAccesses: { type: 'system' },
        isGrantedByRoleAccess: () => false,
      }),
    ).toBe(true);
  });
});
