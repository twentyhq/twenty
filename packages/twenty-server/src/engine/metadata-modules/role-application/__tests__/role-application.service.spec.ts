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
const REMOVED_APPLICATION = buildFlatApplication('removed-application');
const ADDED_APPLICATION = buildFlatApplication('added-application');

const EXISTING_ROLE_APPLICATIONS = [KEPT_APPLICATION, REMOVED_APPLICATION].map(
  (flatApplication) => ({
    id: `role-application-${flatApplication.id}`,
    universalIdentifier: `role-application-${flatApplication.id}`,
    roleId: ROLE_ID,
    roleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
    authorizedApplicationId: flatApplication.id,
    authorizedApplicationUniversalIdentifier:
      flatApplication.universalIdentifier,
  }),
);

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
            [KEPT_APPLICATION, REMOVED_APPLICATION, ADDED_APPLICATION].map(
              (flatApplication) => [flatApplication.id, flatApplication],
            ),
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
  it('replaces the role set: creates the added grant and deletes the removed one', async () => {
    const { service, validateBuildAndRunWorkspaceMigration } = buildService();

    await service.upsertRoleApplications({
      workspaceId: WORKSPACE_ID,
      input: {
        roleId: ROLE_ID,
        authorizedApplicationIds: [KEPT_APPLICATION.id, ADDED_APPLICATION.id],
      },
    });

    expect(validateBuildAndRunWorkspaceMigration).toHaveBeenCalledTimes(1);

    const {
      allFlatEntityOperationByMetadataName,
      applicationUniversalIdentifier,
    } = validateBuildAndRunWorkspaceMigration.mock.calls[0][0];
    const { flatEntityToCreate, flatEntityToDelete } =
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

    const authorizedApplicationIds = await service.upsertRoleApplications({
      workspaceId: WORKSPACE_ID,
      input: {
        roleId: ROLE_ID,
        authorizedApplicationIds: [
          KEPT_APPLICATION.id,
          REMOVED_APPLICATION.id,
          KEPT_APPLICATION.id,
        ],
      },
    });

    expect(validateBuildAndRunWorkspaceMigration).not.toHaveBeenCalled();
    expect(authorizedApplicationIds).toEqual([
      KEPT_APPLICATION.id,
      REMOVED_APPLICATION.id,
    ]);
  });

  it('rejects an application that is not installed in the workspace', async () => {
    const { service, validateBuildAndRunWorkspaceMigration } = buildService();

    const upsertPromise = service.upsertRoleApplications({
      workspaceId: WORKSPACE_ID,
      input: {
        roleId: ROLE_ID,
        authorizedApplicationIds: [KEPT_APPLICATION.id, 'unknown-application'],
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
        input: { roleId: 'unknown-role', authorizedApplicationIds: [] },
      }),
    ).rejects.toMatchObject({ code: PermissionsExceptionCode.ROLE_NOT_FOUND });
  });
});
