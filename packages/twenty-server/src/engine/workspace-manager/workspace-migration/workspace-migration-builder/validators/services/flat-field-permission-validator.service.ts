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
import { validateFieldPermissionUnreadableNestedSource } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-field-permission-unreadable-nested-source.util';
import { validateFieldPermissionGrantsNoDisabledAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-field-permission-grants-no-disabled-action.util';
import { getMarketplaceApplicationRoleRestrictionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-marketplace-application-role-restriction-errors.util';
import { isFieldPermissionRestrictionAdded } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/is-field-permission-restriction-added.util';
import { getRoleNotEditableErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-role-not-editable-errors.util';
import { validateRoleBelongsToCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-belongs-to-caller-application.util';
import { isSameRowLevelPermissionPredicateGroup } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/is-same-row-level-permission-predicate-group.util';

@Injectable()
export class FlatFieldPermissionValidatorService {
  validateFlatFieldPermissionCreation({
    flatEntityToValidate: flatFieldPermissionToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatFieldPermissionMaps: optimisticFlatFieldPermissionMaps,
      flatRoleMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.fieldPermission
  >): FailedFlatEntityValidation<'fieldPermission', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatFieldPermissionToValidate.universalIdentifier,
        roleUniversalIdentifier:
          flatFieldPermissionToValidate.roleUniversalIdentifier,
        objectMetadataUniversalIdentifier:
          flatFieldPermissionToValidate.objectMetadataUniversalIdentifier,
        fieldMetadataUniversalIdentifier:
          flatFieldPermissionToValidate.fieldMetadataUniversalIdentifier,
      },
      metadataName: 'fieldPermission',
      type: 'create',
    });

    validationResult.errors.push(
      ...getMarketplaceApplicationRoleRestrictionErrors({ buildOptions }),
    );

    const existingByUniversalId = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatFieldPermissionToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatFieldPermissionMaps,
    });

    if (isDefined(existingByUniversalId)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Field permission with universal identifier ${flatFieldPermissionToValidate.universalIdentifier} already exists`,
        userFriendlyMessage: msg`Field permission already exists`,
      });
    }

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatFieldPermissionToValidate.roleUniversalIdentifier,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(referencedRole)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.ROLE_NOT_FOUND,
        message: t`Role not found`,
        userFriendlyMessage: msg`Role not found`,
      });
    } else {
      validationResult.errors.push(
        ...validateRoleBelongsToCallerApplication({
          referencedRole,
          buildOptions,
          // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
          isRecordPermissionsChange: true,
        }),
      );

      validationResult.errors.push(
        ...getRoleNotEditableErrors({
          flatRole: referencedRole,
          buildOptions,
          // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
          isRecordPermissionsChange: true,
        }),
      );
    }

    const referencedObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatFieldPermissionToValidate.objectMetadataUniversalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(referencedObjectMetadata)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND,
        message: t`Object metadata not found`,
        userFriendlyMessage: msg`Object metadata not found`,
      });
    }

    const referencedFieldMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatFieldPermissionToValidate.fieldMetadataUniversalIdentifier,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(referencedFieldMetadata)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.FIELD_METADATA_NOT_FOUND,
        message: t`Field metadata not found`,
        userFriendlyMessage: msg`Field metadata not found`,
      });
    }

    validationResult.errors.push(
      ...validateFieldPermissionGrantsNoDisabledAction({
        flatFieldPermission: flatFieldPermissionToValidate,
        flatFieldMetadata: referencedFieldMetadata,
        flatRole: referencedRole,
        applicationDefaultRoleUniversalIdentifier:
          buildOptions.applicationDefaultRoleUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          buildOptions.workspaceCustomApplicationUniversalIdentifier,
      }),
    );

    validationResult.errors.push(
      ...validateFieldPermissionUnreadableNestedSource({
        flatFieldPermission: flatFieldPermissionToValidate,
        flatFieldMetadataMaps,
      }),
    );

    const duplicateForSameRoleObjectField =
      findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMaps({
        flatEntityMaps: optimisticFlatFieldPermissionMaps,
        universalIdentifiers:
          referencedRole?.fieldPermissionUniversalIdentifiers ?? [],
      }).filter(
        (existingFieldPermission) =>
          isDefined(existingFieldPermission) &&
          existingFieldPermission.roleUniversalIdentifier ===
            flatFieldPermissionToValidate.roleUniversalIdentifier &&
          existingFieldPermission.objectMetadataUniversalIdentifier ===
            flatFieldPermissionToValidate.objectMetadataUniversalIdentifier &&
          existingFieldPermission.fieldMetadataUniversalIdentifier ===
            flatFieldPermissionToValidate.fieldMetadataUniversalIdentifier &&
          isSameRowLevelPermissionPredicateGroup({
            fieldPermission: existingFieldPermission,
            otherFieldPermission: flatFieldPermissionToValidate,
          }) &&
          existingFieldPermission.universalIdentifier !==
            flatFieldPermissionToValidate.universalIdentifier,
      );

    if (duplicateForSameRoleObjectField.length > 0) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Field permission for this role, object and field already exists`,
        userFriendlyMessage: msg`This field permission is already set for the role`,
      });
    }

    return validationResult;
  }

  validateFlatFieldPermissionUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatFieldPermissionMaps: optimisticFlatFieldPermissionMaps,
      flatRoleMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    },
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.fieldPermission
  >): FailedFlatEntityValidation<'fieldPermission', 'update'> {
    const existingFlatFieldPermission = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatFieldPermissionMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'fieldPermission',
      type: 'update',
    });

    if (!isDefined(existingFlatFieldPermission)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.FIELD_PERMISSION_NOT_FOUND,
        message: t`Field permission to update not found`,
        userFriendlyMessage: msg`Field permission not found`,
      });

      return validationResult;
    }

    if (
      isFieldPermissionRestrictionAdded({
        existingFlatFieldPermission,
        flatEntityUpdate,
      })
    ) {
      validationResult.errors.push(
        ...getMarketplaceApplicationRoleRestrictionErrors({ buildOptions }),
      );
    }

    const updatedFlatFieldPermission = {
      ...existingFlatFieldPermission,
      ...flatEntityUpdate,
    };

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier: updatedFlatFieldPermission.roleUniversalIdentifier,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(referencedRole)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.ROLE_NOT_FOUND,
        message: t`Role not found`,
        userFriendlyMessage: msg`Role not found`,
      });
    } else {
      validationResult.errors.push(
        ...validateRoleBelongsToCallerApplication({
          referencedRole,
          buildOptions,
          // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
          isRecordPermissionsChange: true,
        }),
      );

      validationResult.errors.push(
        ...getRoleNotEditableErrors({
          flatRole: referencedRole,
          buildOptions,
          // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
          isRecordPermissionsChange: true,
        }),
      );
    }

    if (isDefined(flatEntityUpdate.objectMetadataUniversalIdentifier)) {
      const referencedObjectMetadata = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          updatedFlatFieldPermission.objectMetadataUniversalIdentifier,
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

    if (isDefined(flatEntityUpdate.fieldMetadataUniversalIdentifier)) {
      const referencedFieldMetadata = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          updatedFlatFieldPermission.fieldMetadataUniversalIdentifier,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      if (!isDefined(referencedFieldMetadata)) {
        validationResult.errors.push({
          code: PermissionsExceptionCode.FIELD_METADATA_NOT_FOUND,
          message: t`Field metadata not found`,
          userFriendlyMessage: msg`Field metadata not found`,
        });
      }
    }

    validationResult.errors.push(
      ...validateFieldPermissionGrantsNoDisabledAction({
        flatFieldPermission: updatedFlatFieldPermission,
        flatFieldMetadata: findFlatEntityByUniversalIdentifier({
          universalIdentifier:
            updatedFlatFieldPermission.fieldMetadataUniversalIdentifier,
          flatEntityMaps: flatFieldMetadataMaps,
        }),
        flatRole: referencedRole,
        applicationDefaultRoleUniversalIdentifier:
          buildOptions.applicationDefaultRoleUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          buildOptions.workspaceCustomApplicationUniversalIdentifier,
      }),
    );

    validationResult.errors.push(
      ...validateFieldPermissionUnreadableNestedSource({
        flatFieldPermission: updatedFlatFieldPermission,
        flatFieldMetadataMaps,
      }),
    );

    const isRoleObjectFieldOrPredicateGroupChanged =
      isDefined(flatEntityUpdate.roleUniversalIdentifier) ||
      isDefined(flatEntityUpdate.objectMetadataUniversalIdentifier) ||
      isDefined(flatEntityUpdate.fieldMetadataUniversalIdentifier) ||
      flatEntityUpdate.rowLevelPermissionPredicateGroupUniversalIdentifier !==
        undefined;
    const findFieldPermissionsToCompare = () => {
      if (isRoleObjectFieldOrPredicateGroupChanged) {
        return Object.values(
          optimisticFlatFieldPermissionMaps.byUniversalIdentifier,
        );
      }

      return findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMaps({
        flatEntityMaps: optimisticFlatFieldPermissionMaps,
        universalIdentifiers:
          referencedRole?.fieldPermissionUniversalIdentifiers ?? [],
      });
    };
    const duplicateForSameRoleObjectField =
      findFieldPermissionsToCompare().filter(
        (existingFieldPermission) =>
          isDefined(existingFieldPermission) &&
          existingFieldPermission.roleUniversalIdentifier ===
            updatedFlatFieldPermission.roleUniversalIdentifier &&
          existingFieldPermission.objectMetadataUniversalIdentifier ===
            updatedFlatFieldPermission.objectMetadataUniversalIdentifier &&
          existingFieldPermission.fieldMetadataUniversalIdentifier ===
            updatedFlatFieldPermission.fieldMetadataUniversalIdentifier &&
          isSameRowLevelPermissionPredicateGroup({
            fieldPermission: existingFieldPermission,
            otherFieldPermission: updatedFlatFieldPermission,
          }) &&
          existingFieldPermission.universalIdentifier !== universalIdentifier,
      );

    if (duplicateForSameRoleObjectField.length > 0) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Field permission for this role, object and field already exists`,
        userFriendlyMessage: msg`This field permission is already set for the role`,
      });
    }

    return validationResult;
  }

  validateFlatFieldPermissionDeletion({
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatFieldPermissionMaps: optimisticFlatFieldPermissionMaps,
      flatRoleMaps,
    },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.fieldPermission
  >): FailedFlatEntityValidation<'fieldPermission', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'fieldPermission',
      type: 'delete',
    });

    const existingFlatFieldPermission = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatFieldPermissionMaps,
    });

    if (!isDefined(existingFlatFieldPermission)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.FIELD_PERMISSION_NOT_FOUND,
        message: t`Field permission to delete not found`,
        userFriendlyMessage: msg`Field permission not found`,
      });
    } else {
      const referencedRole = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          existingFlatFieldPermission.roleUniversalIdentifier,
        flatEntityMaps: flatRoleMaps,
      });

      if (isDefined(referencedRole)) {
        validationResult.errors.push(
          ...getRoleNotEditableErrors({
            flatRole: referencedRole,
            buildOptions,
            // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
            isRecordPermissionsChange: true,
          }),
        );
      }
    }

    return validationResult;
  }
}
