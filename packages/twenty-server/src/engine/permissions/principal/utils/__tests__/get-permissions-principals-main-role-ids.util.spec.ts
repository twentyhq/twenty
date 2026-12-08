import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { resolvePermissionsPrincipalsWithRoles } from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { getPermissionsPrincipalsMainRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-main-role-ids.util';

const APPLICATION_ID = 'application-1';

describe('getPermissionsPrincipalsMainRoleIds', () => {
  it('lists every role of a member', () => {
    expect(
      getPermissionsPrincipalsMainRoleIds({
        mainPrincipal: {
          type: 'workspaceMember',
          workspaceMemberId: 'member-1',
          roleIds: ['user-role', 'extra-role'],
        },
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toEqual(['user-role', 'extra-role']);
  });

  it('lists the single role of an agent', () => {
    expect(
      getPermissionsPrincipalsMainRoleIds({
        mainPrincipal: {
          type: 'agent',
          agentId: 'agent-1',
          roleId: 'agent-role',
        },
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toEqual(['agent-role']);
  });

  it('uses the role of an application acting alone, resolved once', () => {
    const principals = resolvePermissionsPrincipalsWithRoles({
      authContext: {
        type: 'application',
        workspace: { id: 'workspace-id' },
        application: { id: APPLICATION_ID },
      },
      roleMaps: {
        userWorkspaceRoleMap: {},
        apiKeyRoleMap: {},
        flatRoleTargetByAgentIdMaps: {},
        flatRoleTargetByApplicationIdMaps: {
          [APPLICATION_ID]: { roleId: 'grant-role' },
        },
        workspaceCustomApplicationId: 'workspace-custom-application-id',
        flatApplicationMaps: {
          byId: {
            [APPLICATION_ID]: {
              id: APPLICATION_ID,
              requestedRoleId: 'requested-role',
              sourceType: ApplicationRegistrationSourceType.LOCAL,
              deletedAt: null,
            },
          },
        },
      },
    });

    expect(principals?.mainPrincipal).toEqual({
      type: 'application',
      applicationId: APPLICATION_ID,
    });
    expect(
      principals ? getPermissionsPrincipalsMainRoleIds(principals) : [],
    ).toEqual(['grant-role']);
  });

  it('gives no role to an application acting alone without one', () => {
    expect(
      getPermissionsPrincipalsMainRoleIds({
        mainPrincipal: { type: 'application', applicationId: APPLICATION_ID },
        applicationPrincipal: {
          type: 'application',
          applicationId: APPLICATION_ID,
        },
      }),
    ).toEqual([]);
  });
});
