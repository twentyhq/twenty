import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { RoleApplicationService } from 'src/engine/metadata-modules/role-application/role-application.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const WORKSPACE_ID = 'workspace-id';
const ROLE_ID = 'role-id';
const ROLE_UNIVERSAL_IDENTIFIER = 'role-universal-identifier';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-64aa-4b6f-b003-9c74b97cee20';

const buildFlatApplication = (id: string): FlatApplication =>
  ({
    id,
    universalIdentifier: `${id}-universal-identifier`,
    deletedAt: null,
  }) as FlatApplication;

const KEPT_APPLICATION = buildFlatApplication('kept-application');
const UPDATED_APPLICATION = buildFlatApplication('updated-application');
const REMOVED_APPLICATION = buildFlatApplication('removed-application');
const ADDED_APPLICATION = buildFlatApplication('added-application');

const EXISTING_ROLE_APPLICATIONS = [
  KEPT_APPLICATION,
  UPDATED_APPLICATION,
  REMOVED_APPLICATION,
].map((flatApplication) => ({
  id: `role-application-${flatApplication.id}`,
  universalIdentifier: `role-application-${flatApplication.id}`,
  roleId: ROLE_ID,
  roleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
  authorizedApplicationId: flatApplication.id,
  authorizedApplicationUniversalIdentifier: flatApplication.universalIdentifier,
  canAccessApplication: true,
  canAccessAllPermissionFlags: true,
}));

const ALL_PERMISSIONS = {
  canAccessApplication: true,
  canAccessAllPermissionFlags: true,
};

const buildService = () => {
  const flatRole = {
    id: ROLE_ID,
    universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
    applicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    roleApplicationIds: EXISTING_ROLE_APPLICATIONS.map(({ id }) => id),
  };

  const validateBuildAndRunWorkspaceMigration = jest
    .fn()
    .mockResolvedValue({ status: 'success' });

  const service = new RoleApplicationService(
    {
      validateBuildAndRunWorkspaceMigration,
    } as unknown as WorkspaceMigrationValidateBuildAndRunService,
    {
      getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
        flatRoleMaps: {
          byUniversalIdentifier: { [ROLE_UNIVERSAL_IDENTIFIER]: flatRole },
          universalIdentifierById: { [ROLE_ID]: ROLE_UNIVERSAL_IDENTIFIER },
          universalIdentifiersByApplicationId: {},
        },
        flatRoleApplicationMaps: {
          byUniversalIdentifier: Object.fromEntries(
            EXISTING_ROLE_APPLICATIONS.map((roleApplication) => [
              roleApplication.universalIdentifier,
              roleApplication,
            ]),
          ),
          universalIdentifierById: Object.fromEntries(
            EXISTING_ROLE_APPLICATIONS.map(({ id, universalIdentifier }) => [
              id,
              universalIdentifier,
            ]),
          ),
          universalIdentifiersByApplicationId: {},
        },
      }),
    } as unknown as WorkspaceManyOrAllFlatEntityMapsCacheService,
    {
      getOrRecompute: jest.fn().mockResolvedValue({
        flatApplicationMaps: {
          byId: Object.fromEntries(
            [
              KEPT_APPLICATION,
              UPDATED_APPLICATION,
              REMOVED_APPLICATION,
              ADDED_APPLICATION,
            ].map((flatApplication) => [flatApplication.id, flatApplication]),
          ),
          idByUniversalIdentifier: {},
        },
      }),
    } as unknown as WorkspaceCacheService,
    {
      findWorkspaceTwentyStandardAndCustomApplicationOrThrow: jest
        .fn()
        .mockResolvedValue({
          workspaceCustomFlatApplication: {
            universalIdentifier:
              WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          },
        }),
    } as unknown as ApplicationService,
  );

  return { service, validateBuildAndRunWorkspaceMigration };
};

describe('RoleApplicationService', () => {
  it('replaces the role set: creates, updates and deletes entries', async () => {
    const { service, validateBuildAndRunWorkspaceMigration } = buildService();

    await service.upsertRoleApplications({
      workspaceId: WORKSPACE_ID,
      input: {
        roleId: ROLE_ID,
        roleApplications: [
          { authorizedApplicationId: KEPT_APPLICATION.id, ...ALL_PERMISSIONS },
          {
            authorizedApplicationId: UPDATED_APPLICATION.id,
            canAccessApplication: true,
            canAccessAllPermissionFlags: false,
          },
          {
            authorizedApplicationId: ADDED_APPLICATION.id,
            canAccessApplication: false,
            canAccessAllPermissionFlags: false,
          },
        ],
      },
    });

    expect(validateBuildAndRunWorkspaceMigration).toHaveBeenCalledTimes(1);

    const {
      allFlatEntityOperationByMetadataName,
      applicationUniversalIdentifier,
    } = validateBuildAndRunWorkspaceMigration.mock.calls[0][0];
    const { flatEntityToCreate, flatEntityToUpdate, flatEntityToDelete } =
      allFlatEntityOperationByMetadataName.roleApplication;

    expect(applicationUniversalIdentifier).toBe(
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    );
    expect(flatEntityToCreate).toHaveLength(1);
    expect(flatEntityToCreate[0]).toMatchObject({
      roleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
      authorizedApplicationUniversalIdentifier:
        ADDED_APPLICATION.universalIdentifier,
      applicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      canAccessApplication: false,
      canAccessAllPermissionFlags: false,
    });
    expect(flatEntityToUpdate).toHaveLength(1);
    expect(flatEntityToUpdate[0]).toMatchObject({
      universalIdentifier: `role-application-${UPDATED_APPLICATION.id}`,
      canAccessApplication: true,
      canAccessAllPermissionFlags: false,
    });
    expect(
      flatEntityToDelete.map(
        ({ authorizedApplicationId }: { authorizedApplicationId: string }) =>
          authorizedApplicationId,
      ),
    ).toEqual([REMOVED_APPLICATION.id]);
  });

  it('runs no migration when the set is unchanged', async () => {
    const { service, validateBuildAndRunWorkspaceMigration } = buildService();

    const roleApplications = await service.upsertRoleApplications({
      workspaceId: WORKSPACE_ID,
      input: {
        roleId: ROLE_ID,
        roleApplications: [
          KEPT_APPLICATION,
          UPDATED_APPLICATION,
          REMOVED_APPLICATION,
        ].map(({ id }) => ({
          authorizedApplicationId: id,
          ...ALL_PERMISSIONS,
        })),
      },
    });

    expect(validateBuildAndRunWorkspaceMigration).not.toHaveBeenCalled();
    expect(
      roleApplications.map(
        ({ authorizedApplicationId }) => authorizedApplicationId,
      ),
    ).toEqual([
      KEPT_APPLICATION.id,
      UPDATED_APPLICATION.id,
      REMOVED_APPLICATION.id,
    ]);
  });

  it('rejects an application listed twice', async () => {
    const { service, validateBuildAndRunWorkspaceMigration } = buildService();

    await expect(
      service.upsertRoleApplications({
        workspaceId: WORKSPACE_ID,
        input: {
          roleId: ROLE_ID,
          roleApplications: [
            {
              authorizedApplicationId: KEPT_APPLICATION.id,
              ...ALL_PERMISSIONS,
            },
            {
              authorizedApplicationId: KEPT_APPLICATION.id,
              canAccessApplication: false,
              canAccessAllPermissionFlags: false,
            },
          ],
        },
      }),
    ).rejects.toMatchObject({ code: PermissionsExceptionCode.INVALID_ARG });
    expect(validateBuildAndRunWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('rejects an application that is not installed in the workspace', async () => {
    const { service, validateBuildAndRunWorkspaceMigration } = buildService();

    const upsertPromise = service.upsertRoleApplications({
      workspaceId: WORKSPACE_ID,
      input: {
        roleId: ROLE_ID,
        roleApplications: [
          { authorizedApplicationId: KEPT_APPLICATION.id, ...ALL_PERMISSIONS },
          {
            authorizedApplicationId: 'unknown-application',
            ...ALL_PERMISSIONS,
          },
        ],
      },
    });

    await expect(upsertPromise).rejects.toBeInstanceOf(PermissionsException);
    await expect(upsertPromise).rejects.toMatchObject({
      code: PermissionsExceptionCode.INVALID_ARG,
    });
    expect(validateBuildAndRunWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('rejects an unknown role', async () => {
    const { service } = buildService();

    await expect(
      service.upsertRoleApplications({
        workspaceId: WORKSPACE_ID,
        input: { roleId: 'unknown-role', roleApplications: [] },
      }),
    ).rejects.toMatchObject({ code: PermissionsExceptionCode.ROLE_NOT_FOUND });
  });
});
