import { isDefined } from 'twenty-shared/utils';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { isPermissionsPrincipalsOwningObject } from 'src/engine/permissions/internal/principal/utils/is-permissions-principals-owning-object.util';
import { resolvePermissionsPrincipalsWithRoles } from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';

const APPLICATION_ID = 'application-id';
const APPLICATION_ROLE_ID = 'application-role-id';

type Principals = Pick<
  PermissionsPrincipalsWithRolesContext,
  'mainPrincipal' | 'limitingPrincipal' | 'applicationPrincipal'
>;

const MEMBER_PRINCIPAL: Principals['mainPrincipal'] = {
  type: 'workspaceMember',
  workspaceMemberId: 'member-id',
  roleIds: ['user-role-id', 'other-user-role-id'],
};

const APPLICATION_PRINCIPAL: Principals['applicationPrincipal'] = {
  type: 'application',
  applicationId: APPLICATION_ID,
  roleId: APPLICATION_ROLE_ID,
};

const isOwning = (
  principals: Principals,
  objectApplicationId = APPLICATION_ID,
) =>
  isPermissionsPrincipalsOwningObject({
    principals,
    flatObjectMetadata: { applicationId: objectApplicationId },
  });

describe('isPermissionsPrincipalsOwningObject', () => {
  it('owns the objects of the application acting alone', () => {
    expect(
      isOwning({
        mainPrincipal: {
          type: 'application',
          applicationId: APPLICATION_ID,
          roleIds: [APPLICATION_ROLE_ID],
        },
        applicationPrincipal: APPLICATION_PRINCIPAL,
      }),
    ).toBe(true);
  });

  it('owns the objects of the application a member acts through', () => {
    expect(
      isOwning({
        mainPrincipal: MEMBER_PRINCIPAL,
        applicationPrincipal: APPLICATION_PRINCIPAL,
      }),
    ).toBe(true);
  });

  it('owns the objects of the application a limiting agent acts through', () => {
    expect(
      isOwning({
        mainPrincipal: MEMBER_PRINCIPAL,
        limitingPrincipal: {
          type: 'agent',
          agentId: 'agent-id',
          roleId: 'agent-role-id',
        },
        applicationPrincipal: APPLICATION_PRINCIPAL,
      }),
    ).toBe(true);
  });

  it("does not own another application's objects", () => {
    expect(
      isOwning(
        {
          mainPrincipal: MEMBER_PRINCIPAL,
          applicationPrincipal: APPLICATION_PRINCIPAL,
        },
        'other-application-id',
      ),
    ).toBe(false);
  });

  it('owns nothing through the custom app', () => {
    expect(
      isOwning({
        mainPrincipal: MEMBER_PRINCIPAL,
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toBe(false);
  });

  it('owns nothing through an application without a role', () => {
    expect(
      isOwning({
        mainPrincipal: MEMBER_PRINCIPAL,
        applicationPrincipal: {
          type: 'application',
          applicationId: APPLICATION_ID,
        },
      }),
    ).toBe(false);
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

    it('owns the objects of twenty-standard once it runs with its grant', () => {
      const principals = resolvePrincipals({
        [TWENTY_STANDARD_APPLICATION_ID]: { roleId: 'admin-grant-role-id' },
      });

      if (!isDefined(principals)) {
        throw new Error('The member should hold a role');
      }

      expect(
        isPermissionsPrincipalsOwningObject({
          principals,
          flatObjectMetadata: { applicationId: TWENTY_STANDARD_APPLICATION_ID },
        }),
      ).toBe(true);
    });
  });
});
