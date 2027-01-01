import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { getRolePermissionFlagItemUniversalIdentifier } from 'src/engine/metadata-modules/role-permission-flag/utils/get-role-permission-flag-item-universal-identifier.util';
import { isRolePermissionFlagOnOneItem } from 'src/engine/metadata-modules/role-permission-flag/utils/is-role-permission-flag-on-one-item.util';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { getPermissionFlagNotFoundError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-permission-flag-not-found-error.util';
import { findEditableApplicationGrant } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-editable-application-grant.util';
import { getRequestedPermissionRemovedError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-requested-permission-removed-error.util';
import { getRoleNotEditableErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-role-not-editable-errors.util';
import { validateRoleBelongsToCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-belongs-to-caller-application.util';

@Injectable()
export class FlatRolePermissionFlagValidatorService {
  validateFlatRolePermissionFlagCreation({
    flatEntityToValidate: flatRolePermissionFlagToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPermissionFlagMaps,
      flatRolePermissionFlagMaps: optimisticFlatRolePermissionFlagMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    },
    buildOptions,
  }: Pick<
    UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.rolePermissionFlag
    >,
    | 'buildOptions'
    | 'flatEntityToValidate'
    | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  >): FailedFlatEntityValidation<'rolePermissionFlag', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier:
          flatRolePermissionFlagToValidate.universalIdentifier,
        permissionFlagUniversalIdentifier:
          flatRolePermissionFlagToValidate.permissionFlagUniversalIdentifier,
        roleUniversalIdentifier:
          flatRolePermissionFlagToValidate.roleUniversalIdentifier,
      },
      metadataName: 'rolePermissionFlag',
      type: 'create',
    });

    const existingByUniversalId = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatRolePermissionFlagToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatRolePermissionFlagMaps,
    });

    if (isDefined(existingByUniversalId)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Role permission flag with universal identifier ${flatRolePermissionFlagToValidate.universalIdentifier} already exists`,
        userFriendlyMessage: msg`Role permission flag already exists`,
      });
    }

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatRolePermissionFlagToValidate.roleUniversalIdentifier,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(referencedRole)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.ROLE_NOT_FOUND,
        message: t`Role not found`,
        userFriendlyMessage: msg`Role not found`,
      });
    } else {
      // Who may use one item is up to its owner, whichever application the role comes from
      if (!isRolePermissionFlagOnOneItem(flatRolePermissionFlagToValidate)) {
        validationResult.errors.push(
          ...validateRoleBelongsToCallerApplication({
            referencedRole,
            buildOptions,
          }),
        );
      }

      validationResult.errors.push(
        ...getRoleNotEditableErrors({
          flatRole: referencedRole,
          flatRoleTargetMaps,
          buildOptions,
          isEditableGrantChange:
            isRolePermissionFlagOnOneItem(flatRolePermissionFlagToValidate) ||
            isDefined(
              findEditableApplicationGrant({
                flatRole: referencedRole,
                flatRoleMaps,
                flatRoleTargetMaps,
                buildOptions,
              }),
            ),
        }),
      );
    }

    const referencedPermissionFlag = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatRolePermissionFlagToValidate.permissionFlagUniversalIdentifier,
      flatEntityMaps: flatPermissionFlagMaps,
    });

    if (!isDefined(referencedPermissionFlag)) {
      validationResult.errors.push(
        getPermissionFlagNotFoundError(
          flatRolePermissionFlagToValidate.permissionFlagUniversalIdentifier,
        ),
      );
    }

    const duplicateForSameRole = Object.values(
      optimisticFlatRolePermissionFlagMaps.byUniversalIdentifier,
    ).filter(
      (pf) =>
        isDefined(pf) &&
        pf.roleUniversalIdentifier ===
          flatRolePermissionFlagToValidate.roleUniversalIdentifier &&
        pf.permissionFlagUniversalIdentifier ===
          flatRolePermissionFlagToValidate.permissionFlagUniversalIdentifier &&
        getRolePermissionFlagItemUniversalIdentifier(pf) ===
          getRolePermissionFlagItemUniversalIdentifier(
            flatRolePermissionFlagToValidate,
          ) &&
        pf.universalIdentifier !==
          flatRolePermissionFlagToValidate.universalIdentifier,
    );

    if (duplicateForSameRole.length > 0) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Permission flag for this role and setting already exists`,
        userFriendlyMessage: msg`This permission is already set for the role`,
      });
    }

    return validationResult;
  }

  validateFlatRolePermissionFlagUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPermissionFlagMaps,
      flatRolePermissionFlagMaps: optimisticFlatRolePermissionFlagMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    },
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.rolePermissionFlag
  >): FailedFlatEntityValidation<'rolePermissionFlag', 'update'> {
    const existingFlatRolePermissionFlag = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatRolePermissionFlagMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'rolePermissionFlag',
      type: 'update',
    });

    if (!isDefined(existingFlatRolePermissionFlag)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.PERMISSION_NOT_FOUND,
        message: t`Permission flag to update not found`,
        userFriendlyMessage: msg`Permission flag not found`,
      });

      return validationResult;
    }

    const updatedFlatRolePermissionFlag = {
      ...existingFlatRolePermissionFlag,
      ...flatEntityUpdate,
    };

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        updatedFlatRolePermissionFlag.roleUniversalIdentifier,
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
        }),
      );

      validationResult.errors.push(
        ...getRoleNotEditableErrors({
          flatRole: referencedRole,
          flatRoleTargetMaps,
          buildOptions,
        }),
      );
    }

    const updatedPermissionFlagUniversalIdentifier =
      flatEntityUpdate.permissionFlagUniversalIdentifier;

    if (isDefined(updatedPermissionFlagUniversalIdentifier)) {
      const referencedPermissionFlag = findFlatEntityByUniversalIdentifier({
        universalIdentifier: updatedPermissionFlagUniversalIdentifier,
        flatEntityMaps: flatPermissionFlagMaps,
      });

      if (!isDefined(referencedPermissionFlag)) {
        validationResult.errors.push(
          getPermissionFlagNotFoundError(
            updatedPermissionFlagUniversalIdentifier,
          ),
        );
      }
    }

    const duplicateForSameRole = Object.values(
      optimisticFlatRolePermissionFlagMaps.byUniversalIdentifier,
    ).filter(
      (pf) =>
        isDefined(pf) &&
        pf.roleUniversalIdentifier ===
          updatedFlatRolePermissionFlag.roleUniversalIdentifier &&
        pf.permissionFlagUniversalIdentifier ===
          updatedFlatRolePermissionFlag.permissionFlagUniversalIdentifier &&
        getRolePermissionFlagItemUniversalIdentifier(pf) ===
          getRolePermissionFlagItemUniversalIdentifier(
            updatedFlatRolePermissionFlag,
          ) &&
        pf.universalIdentifier !== universalIdentifier,
    );

    if (duplicateForSameRole.length > 0) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Permission flag for this role and setting already exists`,
        userFriendlyMessage: msg`This permission is already set for the role`,
      });
    }

    return validationResult;
  }

  validateFlatRolePermissionFlagDeletion({
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRolePermissionFlagMaps: optimisticFlatRolePermissionFlagMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    },
    buildOptions,
  }: Pick<
    UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.rolePermissionFlag
    >,
    | 'buildOptions'
    | 'flatEntityToValidate'
    | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  >): FailedFlatEntityValidation<'rolePermissionFlag', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'rolePermissionFlag',
      type: 'delete',
    });

    const existingFlatRolePermissionFlag = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatRolePermissionFlagMaps,
    });

    if (!isDefined(existingFlatRolePermissionFlag)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.PERMISSION_NOT_FOUND,
        message: t`Permission flag to delete not found`,
        userFriendlyMessage: msg`Permission flag not found`,
      });
    } else {
      const referencedRole = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          existingFlatRolePermissionFlag.roleUniversalIdentifier,
        flatEntityMaps: flatRoleMaps,
      });

      if (isDefined(referencedRole)) {
        const editableGrant = findEditableApplicationGrant({
          flatRole: referencedRole,
          flatRoleMaps,
          flatRoleTargetMaps,
          buildOptions,
        });

        validationResult.errors.push(
          ...getRoleNotEditableErrors({
            flatRole: referencedRole,
            flatRoleTargetMaps,
            buildOptions,
            isEditableGrantChange:
              isRolePermissionFlagOnOneItem(existingFlatRolePermissionFlag) ||
              isDefined(editableGrant),
          }),
        );

        const isPermissionFlagRequested =
          !isRolePermissionFlagOnOneItem(existingFlatRolePermissionFlag) &&
          (editableGrant?.requestedFlatRole?.rolePermissionFlagUniversalIdentifiers.some(
            (requestedUniversalIdentifier) =>
              optimisticFlatRolePermissionFlagMaps.byUniversalIdentifier[
                requestedUniversalIdentifier
              ]?.permissionFlagUniversalIdentifier ===
              existingFlatRolePermissionFlag.permissionFlagUniversalIdentifier,
          ) ??
            false);

        if (isPermissionFlagRequested) {
          validationResult.errors.push(getRequestedPermissionRemovedError());
        }
      }
    }

    return validationResult;
  }
}
