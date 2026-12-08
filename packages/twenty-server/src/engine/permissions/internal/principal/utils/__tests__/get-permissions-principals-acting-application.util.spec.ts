import { isDefined } from 'twenty-shared/utils';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { getPermissionsPrincipalsActingApplication } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-acting-application.util';
import { resolvePermissionsPrincipalsWithRoles } from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import {
  type PermissionsApplicationPrincipalWithRole,
  type PermissionsMainPrincipalWithRole,
  type PermissionsPrincipalsWithRolesContext,
} from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

const APPLICATION_ID = 'application-1';
const APPLICATION_ROLE_ID = 'application-role';

const ACTING_APPLICATION = {
  applicationId: APPLICATION_ID,
  roleId: APPLICATION_ROLE_ID,
};

const applicationPrincipal: PermissionsApplicationPrincipalWithRole = {
  type: 'application',
  roleId: APPLICATION_ROLE_ID,
  applicationId: APPLICATION_ID,
};

const memberPrincipal: PermissionsMainPrincipalWithRole = {
  type: 'workspaceMember',
  roleIds: ['user-role', 'extra-role'],
  workspaceMemberId: 'member-1',
};

const getActingApplication = (
  principals: Omit<PermissionsPrincipalsWithRolesContext, 'workspaceId'>,
) => getPermissionsPrincipalsActingApplication({ principals });

describe('getPermissionsPrincipalsActingApplication', () => {
  it('returns the application a member acts through', () => {
    expect(
      getActingApplication({
        mainPrincipal: memberPrincipal,
        applicationPrincipal,
      }),
    ).toEqual(ACTING_APPLICATION);
  });

  it('returns the application acting alone', () => {
    expect(
      getActingApplication({
        mainPrincipal: {
          type: 'application',
          applicationId: APPLICATION_ID,
          roleIds: [APPLICATION_ROLE_ID],
        },
        applicationPrincipal,
      }),
    ).toEqual(ACTING_APPLICATION);
  });

  it('returns the application whatever roles the member holds', () => {
    expect(
      getActingApplication({
        mainPrincipal: {
          ...memberPrincipal,
          roleIds: ['user-role', APPLICATION_ROLE_ID],
        },
        applicationPrincipal,
      }),
    ).toEqual(ACTING_APPLICATION);
  });

  it('returns the application a limiting agent acts through', () => {
    expect(
      getActingApplication({
        mainPrincipal: memberPrincipal,
        limitingPrincipal: {
          type: 'agent',
          agentId: 'agent-1',
          roleId: 'agent-role',
        },
        applicationPrincipal,
      }),
    ).toEqual(ACTING_APPLICATION);
  });

  it('returns the application an agent acts for', () => {
    expect(
      getActingApplication({
        mainPrincipal: {
          type: 'agent',
          agentId: 'agent-1',
          roleIds: ['agent-role'],
        },
        applicationPrincipal,
      }),
    ).toEqual(ACTING_APPLICATION);
  });

  it('ignores the custom app', () => {
    expect(
      getActingApplication({
        mainPrincipal: memberPrincipal,
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toBeUndefined();
  });

  it('ignores an application without a role of its own', () => {
    expect(
      getActingApplication({
        mainPrincipal: memberPrincipal,
        applicationPrincipal: {
          type: 'application',
          applicationId: APPLICATION_ID,
        },
      }),
    ).toBeUndefined();
  });

  describe('for a member holding Admin acting through twenty-standard', () => {
    const TWENTY_STANDARD_APPLICATION_ID = 'twenty-standard-application-id';
    const ADMIN_ROLE_ID = 'admin-role-id';

    const resolvePrincipals = (
      flatRoleTargetByApplicationIdMaps: Record<string, { roleId: string }>,
    ) =>
      resolvePermissionsPrincipalsWithRoles({
        authContext: {
          type: 'user',
          workspace: { id: 'workspace-id' },
          workspaceMemberId: 'member-1',
          application: { id: TWENTY_STANDARD_APPLICATION_ID },
        },
        roleMaps: {
          userWorkspaceRoleMap: { 'user-workspace-1': [ADMIN_ROLE_ID] },
          apiKeyRoleMap: {},
          flatRoleTargetByAgentIdMaps: {},
          flatRoleTargetByApplicationIdMaps,
          workspaceCustomApplicationId: 'workspace-custom-application-id',
          flatWorkspaceMemberMaps: {
            byId: { 'member-1': { userId: 'user-1' } },
            userWorkspaceIdByUserId: { 'user-1': 'user-workspace-1' },
          },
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
        [TWENTY_STANDARD_APPLICATION_ID]: { roleId: 'admin-grant-role-id' },
      });

      if (!isDefined(principals)) {
        throw new Error('The member should hold a role');
      }

      expect(getPermissionsPrincipalsActingApplication({ principals })).toEqual(
        {
          applicationId: TWENTY_STANDARD_APPLICATION_ID,
          roleId: 'admin-grant-role-id',
        },
      );
    });
  });
});
