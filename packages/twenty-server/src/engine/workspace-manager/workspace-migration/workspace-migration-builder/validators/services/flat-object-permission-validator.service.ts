import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-universal-identifier-in-universal-flat-entity-maps.util';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { validateObjectPermissionGrantsNoDisabledAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-object-permission-grants-no-disabled-action.util';
import { findEditableApplicationGrant } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-editable-application-grant.util';
import { getGrantRoleRequestedMinimumErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-grant-role-requested-minimum-errors.util';
import { getRoleNotEditableErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-role-not-editable-errors.util';
import { validateRoleBelongsToCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-belongs-to-caller-application.util';

@Injectable()
export class FlatObjectPermissionValidatorService {
  validateFlatObjectPermissionCreation({
    flatEntityToValidate: flatObjectPermissionToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatObjectPermissionMaps: optimisticFlatObjectPermissionMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatObjectMetadataMaps,
    },
    additionalCacheDataMaps: { featureFlagsMap },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.objectPermission
  >): FailedFlatEntityValidation<'objectPermission', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatObjectPermissionToValidate.universalIdentifier,
        roleUniversalIdentifier:
          flatObjectPermissionToValidate.roleUniversalIdentifier,
        objectMetadataUniversalIdentifier:
          flatObjectPermissionToValidate.objectMetadataUniversalIdentifier,
      },
      metadataName: 'objectPermission',
      type: 'create',
    });

    const existingByUniversalId = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatObjectPermissionToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatObjectPermissionMaps,
    });

    if (isDefined(existingByUniversalId)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Object permission with universal identifier ${flatObjectPermissionToValidate.universalIdentifier} already exists`,
        userFriendlyMessage: msg`Object permission already exists`,
      });
    }

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatObjectPermissionToValidate.roleUniversalIdentifier,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(referencedRole)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.ROLE_NOT_FOUND,
        message: t`Role not found`,
        userFriendlyMessage: msg`Role not found`,
      });
    } else {
      const editableGrant = findEditableApplicationGrant({
        flatRole: referencedRole,
        flatRoleMaps,
        flatRoleTargetMaps,
        featureFlagsMap,
        buildOptions,
      });

      validationResult.errors.push(
        ...validateRoleBelongsToCallerApplication({
          referencedRole,
          buildOptions,
        }),
      );

      validationResult.errors.push(
        ...getRoleNotEditableErrors({
          flatRole: referencedRole,
          flatRoleTargetMaps,
          buildOptions,
          // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
          isRecordPermissionsChange: true,
          isEditableGrantChange: isDefined(editableGrant),
        }),
      );

      if (isDefined(editableGrant)) {
        validationResult.errors.push(
          ...getGrantRoleRequestedMinimumErrors({
            requestedFlatRole: editableGrant.requestedFlatRole,
            fromRoleRecordsSwitches: referencedRole,
            toRoleRecordsSwitches: referencedRole,
            flatObjectPermissionMaps: optimisticFlatObjectPermissionMaps,
            objectUniversalIdentifier:
              flatObjectPermissionToValidate.objectMetadataUniversalIdentifier,
            fromObjectRecordsPermissions: undefined,
            toObjectRecordsPermissions: flatObjectPermissionToValidate,
          }),
        );
      }
    }

    const referencedObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatObjectPermissionToValidate.objectMetadataUniversalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(referencedObjectMetadata)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
        message: t`Object metadata not found`,
        userFriendlyMessage: msg`Object metadata not found`,
      });
    }

    validationResult.errors.push(
      ...validateObjectPermissionGrantsNoDisabledAction({
        flatObjectPermission: flatObjectPermissionToValidate,
        flatObjectMetadata: referencedObjectMetadata,
        flatRole: referencedRole,
        applicationDefaultRoleUniversalIdentifier:
          buildOptions.applicationDefaultRoleUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          buildOptions.workspaceCustomApplicationUniversalIdentifier,
      }),
    );

    const duplicateForSameRoleAndObject =
      findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMaps({
        flatEntityMaps: optimisticFlatObjectPermissionMaps,
        universalIdentifiers:
          referencedRole?.objectPermissionUniversalIdentifiers ?? [],
      }).filter(
        (existingObjectPermission) =>
          isDefined(existingObjectPermission) &&
          existingObjectPermission.roleUniversalIdentifier ===
            flatObjectPermissionToValidate.roleUniversalIdentifier &&
          existingObjectPermission.objectMetadataUniversalIdentifier ===
            flatObjectPermissionToValidate.objectMetadataUniversalIdentifier &&
          existingObjectPermission.universalIdentifier !==
            flatObjectPermissionToValidate.universalIdentifier,
      );

    if (duplicateForSameRoleAndObject.length > 0) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Object permission for this role and object already exists`,
        userFriendlyMessage: msg`This object permission is already set for the role`,
      });
    }

    return validationResult;
  }

  validateFlatObjectPermissionUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatObjectPermissionMaps: optimisticFlatObjectPermissionMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatObjectMetadataMaps,
    },
    additionalCacheDataMaps: { featureFlagsMap },
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.objectPermission
  >): FailedFlatEntityValidation<'objectPermission', 'update'> {
    const existingFlatObjectPermission = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatObjectPermissionMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'objectPermission',
      type: 'update',
    });

    if (!isDefined(existingFlatObjectPermission)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.OBJECT_PERMISSION_NOT_FOUND,
        message: t`Object permission to update not found`,
        userFriendlyMessage: msg`Object permission not found`,
      });

      return validationResult;
    }

    const updatedFlatObjectPermission = {
      ...existingFlatObjectPermission,
      ...flatEntityUpdate,
    };

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier: updatedFlatObjectPermission.roleUniversalIdentifier,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(referencedRole)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.ROLE_NOT_FOUND,
        message: t`Role not found`,
        userFriendlyMessage: msg`Role not found`,
      });
    } else {
      const editableGrant = findEditableApplicationGrant({
        flatRole: referencedRole,
        flatRoleMaps,
        flatRoleTargetMaps,
        featureFlagsMap,
        buildOptions,
      });

      validationResult.errors.push(
        ...validateRoleBelongsToCallerApplication({
          referencedRole,
          buildOptions,
        }),
      );

      validationResult.errors.push(
        ...getRoleNotEditableErrors({
          flatRole: referencedRole,
          flatRoleTargetMaps,
          buildOptions,
          // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
          isRecordPermissionsChange: true,
          isEditableGrantChange: isDefined(editableGrant),
        }),
      );

      if (isDefined(editableGrant)) {
        validationResult.errors.push(
          ...getGrantRoleRequestedMinimumErrors({
            requestedFlatRole: editableGrant.requestedFlatRole,
            fromRoleRecordsSwitches: referencedRole,
            toRoleRecordsSwitches: referencedRole,
            flatObjectPermissionMaps: optimisticFlatObjectPermissionMaps,
            objectUniversalIdentifier:
              updatedFlatObjectPermission.objectMetadataUniversalIdentifier,
            fromObjectRecordsPermissions: existingFlatObjectPermission,
            toObjectRecordsPermissions: updatedFlatObjectPermission,
          }),
        );
      }
    }

    if (isDefined(flatEntityUpdate.objectMetadataUniversalIdentifier)) {
      const referencedObjectMetadata = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          updatedFlatObjectPermission.objectMetadataUniversalIdentifier,
        flatEntityMaps: flatObjectMetadataMaps,
      });

      if (!isDefined(referencedObjectMetadata)) {
        validationResult.errors.push({
          code: PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
          message: t`Object metadata not found`,
          userFriendlyMessage: msg`Object metadata not found`,
        });
      }
    }

    validationResult.errors.push(
      ...validateObjectPermissionGrantsNoDisabledAction({
        flatObjectPermission: updatedFlatObjectPermission,
        flatObjectMetadata: findFlatEntityByUniversalIdentifier({
          universalIdentifier:
            updatedFlatObjectPermission.objectMetadataUniversalIdentifier,
          flatEntityMaps: flatObjectMetadataMaps,
        }),
        flatRole: referencedRole,
        applicationDefaultRoleUniversalIdentifier:
          buildOptions.applicationDefaultRoleUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          buildOptions.workspaceCustomApplicationUniversalIdentifier,
      }),
    );

    const isRoleOrObjectChanged =
      isDefined(flatEntityUpdate.roleUniversalIdentifier) ||
      isDefined(flatEntityUpdate.objectMetadataUniversalIdentifier);

    if (!isRoleOrObjectChanged) {
      return validationResult;
    }

    const duplicateForSameRoleAndObject = Object.values(
      optimisticFlatObjectPermissionMaps.byUniversalIdentifier,
    ).filter(
      (existingObjectPermission) =>
        isDefined(existingObjectPermission) &&
        existingObjectPermission.roleUniversalIdentifier ===
          updatedFlatObjectPermission.roleUniversalIdentifier &&
        existingObjectPermission.objectMetadataUniversalIdentifier ===
          updatedFlatObjectPermission.objectMetadataUniversalIdentifier &&
        existingObjectPermission.universalIdentifier !== universalIdentifier,
    );

    if (duplicateForSameRoleAndObject.length > 0) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Object permission for this role and object already exists`,
        userFriendlyMessage: msg`This object permission is already set for the role`,
      });
    }

    return validationResult;
  }

  validateFlatObjectPermissionDeletion({
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatObjectPermissionMaps: optimisticFlatObjectPermissionMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    },
    additionalCacheDataMaps: { featureFlagsMap },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.objectPermission
  >): FailedFlatEntityValidation<'objectPermission', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'objectPermission',
      type: 'delete',
    });

    const existingFlatObjectPermission = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatObjectPermissionMaps,
    });

    if (!isDefined(existingFlatObjectPermission)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.OBJECT_PERMISSION_NOT_FOUND,
        message: t`Object permission to delete not found`,
        userFriendlyMessage: msg`Object permission not found`,
      });
    } else {
      const referencedRole = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          existingFlatObjectPermission.roleUniversalIdentifier,
        flatEntityMaps: flatRoleMaps,
      });

      if (isDefined(referencedRole)) {
        const editableGrant = findEditableApplicationGrant({
          flatRole: referencedRole,
          flatRoleMaps,
          flatRoleTargetMaps,
          featureFlagsMap,
          buildOptions,
        });

        validationResult.errors.push(
          ...getRoleNotEditableErrors({
            flatRole: referencedRole,
            flatRoleTargetMaps,
            buildOptions,
            // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
            isRecordPermissionsChange: true,
            isEditableGrantChange: isDefined(editableGrant),
          }),
        );

        if (isDefined(editableGrant)) {
          validationResult.errors.push(
            ...getGrantRoleRequestedMinimumErrors({
              requestedFlatRole: editableGrant.requestedFlatRole,
              fromRoleRecordsSwitches: referencedRole,
              toRoleRecordsSwitches: referencedRole,
              flatObjectPermissionMaps: optimisticFlatObjectPermissionMaps,
              objectUniversalIdentifier:
                existingFlatObjectPermission.objectMetadataUniversalIdentifier,
              fromObjectRecordsPermissions: existingFlatObjectPermission,
              toObjectRecordsPermissions: undefined,
            }),
          );
        }
      }
    }

    return validationResult;
  }
}
