import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationGrantRoleEditService } from 'src/engine/metadata-modules/role/services/application-grant-role-edit.service';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';

const WORKSPACE = {
  id: 'workspace-id',
  workspaceCustomApplicationId: 'custom-application-id',
};
const APPLICATION = { id: 'app-id', universalIdentifier: 'app-uid' };

const buildFlatRole = (universalIdentifier: string, overrides = {}) => ({
  universalIdentifier,
  applicationId: WORKSPACE.workspaceCustomApplicationId,
  canBeAssignedToApplications: true,
  ...overrides,
});

const FLAT_ROLES = {
  grant: buildFlatRole('grant'),
  member: buildFlatRole('member', { canBeAssignedToApplications: false }),
  requested: buildFlatRole('requested', { applicationId: APPLICATION.id }),
  unassigned: buildFlatRole('unassigned'),
};

const buildService = ({
  isFlagEnabled = true,
  hasApplicationsPermission = true,
} = {}) => {
  const withLock = jest.fn((edit: () => Promise<unknown>) => edit());

  const dependencies = {
    applicationService: {
      findOneApplicationOrThrow: jest.fn().mockResolvedValue(APPLICATION),
    },
    cacheLockService: { withLock },
    featureFlagService: {
      isFeatureEnabled: jest.fn().mockResolvedValue(isFlagEnabled),
    },
    settingPermissionsService: {
      hasPermissionFlag: jest.fn().mockResolvedValue(hasApplicationsPermission),
    },
    flatEntityMapsCacheService: {
      getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
        flatRoleMaps: {
          byUniversalIdentifier: FLAT_ROLES,
          universalIdentifierById: { 'grant-id': 'grant' },
        },
        flatRoleTargetMaps: {
          byUniversalIdentifier: {
            agentTarget: {
              roleUniversalIdentifier: 'grant',
              targetApplicationId: null,
            },
            applicationTarget: {
              roleUniversalIdentifier: 'grant',
              targetApplicationId: APPLICATION.id,
            },
          },
        },
      }),
    },
  };

  const service = new ApplicationGrantRoleEditService(
    ...(Object.values(dependencies) as unknown as ConstructorParameters<
      typeof ApplicationGrantRoleEditService
    >),
  );

  return { service, withLock };
};

describe('ApplicationGrantRoleEditService', () => {
  describe('findGrantedApplication', () => {
    it.each([
      { role: { id: 'grant-id' } },
      { role: { universalIdentifier: 'grant' } },
    ])(
      'finds the app of a grant also assigned to an agent, from $role',
      async ({ role }) => {
        const { service } = buildService();

        await expect(
          service.findGrantedApplication({ workspace: WORKSPACE, role }),
        ).resolves.toEqual(APPLICATION);
      },
    );

    it.each(['member', 'requested', 'unassigned', 'unknown'])(
      'finds nothing for the %s role',
      async (universalIdentifier) => {
        const { service } = buildService();

        await expect(
          service.findGrantedApplication({
            workspace: WORKSPACE,
            role: { universalIdentifier },
          }),
        ).resolves.toBeUndefined();
      },
    );

    it('finds nothing while the feature flag is off', async () => {
      const { service } = buildService({ isFlagEnabled: false });

      await expect(
        service.findGrantedApplication({
          workspace: WORKSPACE,
          role: { id: 'grant-id' },
        }),
      ).resolves.toBeUndefined();
    });
  });

  describe('assertCanEditApplicationGrant', () => {
    const authContext = {} as WorkspaceAuthContext;

    it('lets a caller with APPLICATIONS through', async () => {
      const { service } = buildService();

      await expect(
        service.assertCanEditApplicationGrant(authContext),
      ).resolves.toBeUndefined();
    });

    it('refuses a caller without APPLICATIONS', async () => {
      const { service } = buildService({ hasApplicationsPermission: false });

      await expect(
        service.assertCanEditApplicationGrant(authContext),
      ).rejects.toMatchObject({
        code: PermissionsExceptionCode.PERMISSION_DENIED,
      });
    });
  });

  it('runs the edit under the lock of the granted app', async () => {
    const { service, withLock } = buildService();
    const edit = jest.fn().mockResolvedValue('edited');

    await expect(
      service.withApplicationLock({
        workspaceId: WORKSPACE.id,
        application: APPLICATION,
        edit,
      }),
    ).resolves.toBe('edited');
    expect(withLock).toHaveBeenCalledWith(
      edit,
      'application-lifecycle:workspace-id:app-uid',
      expect.anything(),
    );
  });
});
