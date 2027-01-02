import { isDefined } from 'twenty-shared/utils';

import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { getPermissionsPrincipalsActingApplication } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-acting-application.util';
import { resolvePermissionsPrincipalsWithRoles } from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';

const APPLICATION_ID = 'application-1';
const APPLICATION_ROLE_ID = 'application-role';

describe('getPermissionsPrincipalsActingApplication', () => {
  it('returns the application a member acts through', () => {
    expect(
      getPermissionsPrincipalsActingApplication({
        principals: {
          mainPrincipal: {
            type: 'workspaceMember',
            userWorkspaceId: 'user-workspace-id',
            roleIds: ['user-role'],
            workspaceMemberId: 'member-1',
          },
          applicationPrincipal: {
            type: 'application',
            roleId: APPLICATION_ROLE_ID,
            applicationId: APPLICATION_ID,
          },
        },
      }),
    ).toEqual({
      applicationId: APPLICATION_ID,
      roleIds: [APPLICATION_ROLE_ID],
    });
  });

  it('returns the application acting alone', () => {
    expect(
      getPermissionsPrincipalsActingApplication({
        principals: {
          mainPrincipal: {
            type: 'application',
            roleIds: [APPLICATION_ROLE_ID],
            applicationId: APPLICATION_ID,
          },
          applicationPrincipal: {
            type: 'application',
            roleId: APPLICATION_ROLE_ID,
            applicationId: APPLICATION_ID,
          },
        },
      }),
    ).toEqual({
      applicationId: APPLICATION_ID,
      roleIds: [APPLICATION_ROLE_ID],
    });
  });

  it('ignores an app role the member also holds', () => {
    expect(
      getPermissionsPrincipalsActingApplication({
        principals: {
          mainPrincipal: {
            type: 'workspaceMember',
            userWorkspaceId: 'user-workspace-id',
            roleIds: [APPLICATION_ROLE_ID],
            workspaceMemberId: 'member-1',
          },
          applicationPrincipal: {
            type: 'application',
            roleId: APPLICATION_ROLE_ID,
            applicationId: APPLICATION_ID,
          },
        },
      }),
    ).toBeUndefined();
  });

  it('ignores the custom app', () => {
    expect(
      getPermissionsPrincipalsActingApplication({
        principals: {
          mainPrincipal: {
            type: 'workspaceMember',
            userWorkspaceId: 'user-workspace-id',
            roleIds: ['user-role'],
            workspaceMemberId: 'member-1',
          },
          applicationPrincipal: { type: 'customApplication' },
        },
      }),
    ).toBeUndefined();
  });

  it('ignores an application without a role of its own', () => {
    expect(
      getPermissionsPrincipalsActingApplication({
        principals: {
          mainPrincipal: {
            type: 'workspaceMember',
            userWorkspaceId: 'user-workspace-id',
            roleIds: ['user-role'],
            workspaceMemberId: 'member-1',
          },
          applicationPrincipal: {
            type: 'application',
            applicationId: APPLICATION_ID,
          },
        },
      }),
    ).toBeUndefined();
  });

  describe('for a member holding Admin acting through twenty-standard', () => {
    const TWENTY_STANDARD_APPLICATION_ID = 'twenty-standard-application-id';
    const ADMIN_ROLE_ID = 'admin-role-id';

    const resolvePrincipals = (
      targetApplicationId: RoleIdsByTarget['targetApplicationId'],
    ) =>
      resolvePermissionsPrincipalsWithRoles({
        runtimeLimitingRoles: [],
        authContext: {
          type: 'user',
          workspace: { id: 'workspace-id' },
          userWorkspaceId: 'user-workspace-1',
          workspaceMemberId: 'member-1',
          application: { id: TWENTY_STANDARD_APPLICATION_ID },
        },
        roleMaps: {
          roleIdsByTarget: {
            ...createEmptyRoleIdsByTarget(),
            userWorkspaceId: { 'user-workspace-1': [ADMIN_ROLE_ID] },
            targetApplicationId,
          },
          apiKeyMap: {},
          workspaceCustomApplicationId: 'workspace-custom-application-id',
          flatApplicationMaps: {
            byId: {
              [TWENTY_STANDARD_APPLICATION_ID]: {
                id: TWENTY_STANDARD_APPLICATION_ID,
                requestedRoleId: ADMIN_ROLE_ID,
                sourceType: ApplicationRegistrationSourceType.LOCAL,
                deletedAt: null,
              },
            },
          },
        },
      });

    it('denies the member rather than acting with Admin when twenty-standard has no grant', () => {
      expect(resolvePrincipals({})).toBeUndefined();
    });

    it('acts through twenty-standard once it runs with its grant', () => {
      const principals = resolvePrincipals({
        [TWENTY_STANDARD_APPLICATION_ID]: ['admin-grant-role-id'],
      });

      if (!isDefined(principals)) {
        throw new Error('The member should hold a role');
      }

      expect(getPermissionsPrincipalsActingApplication({ principals })).toEqual(
        {
          applicationId: TWENTY_STANDARD_APPLICATION_ID,
          roleIds: ['admin-grant-role-id'],
        },
      );
    });
  });
});
