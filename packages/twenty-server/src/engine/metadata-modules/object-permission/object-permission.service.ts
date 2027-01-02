import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import {
  DISABLEABLE_OBJECT_PERMISSION_ACTIONS,
  type ObjectPermissionAction,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import {
  buildUniversalFlatObjectPermission,
  type ObjectPermissionGrants,
} from 'src/engine/metadata-modules/flat-object-permission/utils/build-universal-flat-object-permission.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import {
  type ObjectPermissionInput,
  type UpsertObjectPermissionsInput,
} from 'src/engine/metadata-modules/object-permission/dtos/upsert-object-permissions.input';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';

const resolveObjectPermissionGrants = ({
  desired,
  current,
}: {
  desired: ObjectPermissionInput;
  current: FlatObjectPermission | undefined;
}): ObjectPermissionGrants => {
  // null resets a permission to the role default, undefined leaves it as it is
  const resolveGrant = (action: ObjectPermissionAction) =>
    desired[action] !== undefined ? desired[action] : current?.[action];

  return {
    canReadObjectRecords: resolveGrant('canReadObjectRecords'),
    // creating follows updating until the input can tell them apart
    canCreateObjectRecords:
      desired.canUpdateObjectRecords !== undefined
        ? desired.canUpdateObjectRecords
        : current?.canCreateObjectRecords,
    canUpdateObjectRecords: resolveGrant('canUpdateObjectRecords'),
    canSoftDeleteObjectRecords: resolveGrant('canSoftDeleteObjectRecords'),
    canDestroyObjectRecords: resolveGrant('canDestroyObjectRecords'),
  };
};

@Injectable()
export class ObjectPermissionService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
  ) {}

  public async upsertObjectPermissions({
    workspaceId,
    authContext,
    input,
  }: {
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
    input: UpsertObjectPermissionsInput;
  }): Promise<FlatObjectPermission[]> {
    const { flatObjectPermissionMaps, flatRoleMaps, flatObjectMetadataMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatObjectPermissionMaps',
            'flatRoleMaps',
            'flatObjectMetadataMaps',
          ],
        },
      );

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: input.roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(flatRole)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
        {
          userFriendlyMessage: msg`The role you are trying to modify could not be found.`,
        },
      );
    }

    const currentObjectPermissions = this.findObjectPermissionsOfRole({
      flatObjectPermissionMaps,
      flatRole,
    });
    const desiredObjectPermissions = input.objectPermissions.map((desired) => {
      const current = currentObjectPermissions.find(
        ({ objectMetadataId }) => objectMetadataId === desired.objectMetadataId,
      );

      return {
        objectMetadataId: desired.objectMetadataId,
        current,
        grants: resolveObjectPermissionGrants({ desired, current }),
      };
    });

    for (const { grants } of desiredObjectPermissions) {
      this.validateReadAndWriteConsistencyOrThrow({ grants, flatRole });
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const now = new Date().toISOString();
    const flatEntityToCreate: (UniversalFlatObjectPermission & {
      id: string;
    })[] = [];
    const flatEntityToUpdate: UniversalFlatObjectPermission[] = [];

    for (const {
      objectMetadataId,
      current,
      grants,
    } of desiredObjectPermissions) {
      const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: objectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      });

      if (!isDefined(flatObjectMetadata)) {
        throw new PermissionsException(
          'Object metadata id not found',
          PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
          {
            userFriendlyMessage: msg`The object you are trying to set permissions for could not be found. It may have been deleted.`,
          },
        );
      }

      if (!isDefined(current)) {
        flatEntityToCreate.push(
          buildUniversalFlatObjectPermission({
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
            roleUniversalIdentifier: flatRole.universalIdentifier,
            objectMetadataUniversalIdentifier:
              flatObjectMetadata.universalIdentifier,
            grants,
            now,
          }),
        );
      } else if (
        DISABLEABLE_OBJECT_PERMISSION_ACTIONS.some(
          (action) => grants[action] !== current[action],
        )
      ) {
        flatEntityToUpdate.push({ ...current, ...grants, updatedAt: now });
      }
    }

    const desiredObjectMetadataIds = new Set(
      input.objectPermissions.map(({ objectMetadataId }) => objectMetadataId),
    );
    const isDesired = ({
      objectMetadataId,
    }: Pick<FlatObjectPermission, 'objectMetadataId'>) =>
      desiredObjectMetadataIds.has(objectMetadataId);
    const flatEntityToDelete = currentObjectPermissions.filter(
      (current) => !isDesired(current),
    );

    if (
      flatEntityToCreate.length === 0 &&
      flatEntityToUpdate.length === 0 &&
      flatEntityToDelete.length === 0
    ) {
      return currentObjectPermissions.filter(isDesired);
    }

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            objectPermission: {
              flatEntityToCreate,
              flatEntityToUpdate,
              flatEntityToDelete,
            },
          },
          workspaceId,
          authContext,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (buildAndRunResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        buildAndRunResult,
        'Validation errors occurred while upserting object permissions',
      );
    }

    const { flatObjectPermissionMaps: freshFlatObjectPermissionMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectPermissionMaps'],
        },
      );

    return this.findObjectPermissionsOfRole({
      flatObjectPermissionMaps: freshFlatObjectPermissionMaps,
      flatRole,
    }).filter(isDesired);
  }

  private findObjectPermissionsOfRole({
    flatObjectPermissionMaps,
    flatRole,
  }: {
    flatObjectPermissionMaps: FlatEntityMaps<FlatObjectPermission>;
    flatRole: Pick<FlatRole, 'universalIdentifier'>;
  }): FlatObjectPermission[] {
    return Object.values(flatObjectPermissionMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        ({ roleUniversalIdentifier }) =>
          roleUniversalIdentifier === flatRole.universalIdentifier,
      );
  }

  private validateReadAndWriteConsistencyOrThrow({
    grants,
    flatRole,
  }: {
    grants: ObjectPermissionGrants;
    flatRole: Pick<
      FlatRole,
      | 'canReadAllObjectRecords'
      | 'canUpdateAllObjectRecords'
      | 'canSoftDeleteAllObjectRecords'
      | 'canDestroyAllObjectRecords'
    >;
  }): void {
    const canRead =
      grants.canReadObjectRecords ?? flatRole.canReadAllObjectRecords;
    const canWrite =
      (grants.canUpdateObjectRecords ?? flatRole.canUpdateAllObjectRecords) ||
      (grants.canSoftDeleteObjectRecords ??
        flatRole.canSoftDeleteAllObjectRecords) ||
      (grants.canDestroyObjectRecords ?? flatRole.canDestroyAllObjectRecords);

    if (!canRead && canWrite) {
      throw new PermissionsException(
        PermissionsExceptionMessage.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT,
        PermissionsExceptionCode.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT,
        {
          userFriendlyMessage: msg`You cannot grant edit permissions without also granting read permissions. Please enable read access first.`,
        },
      );
    }
  }
}
