import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { MEMBER_ROLE_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import {
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { getMarketplaceApplicationRoleAssignabilityErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-marketplace-application-role-assignability-errors.util';
import { findEditableApplicationGrant } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-editable-application-grant.util';
import { ROLE_WIDE_ACCESS_KEYS } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/role-wide-access-keys.constant';
import { getGrantRoleRequestedAccessSwitchErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-grant-role-requested-access-switch-errors.util';
import { getGrantRoleRequestedMinimumErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-grant-role-requested-minimum-errors.util';
import { getRoleNotEditableErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-role-not-editable-errors.util';
import { validateRoleBelongsToCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-belongs-to-caller-application.util';
import { validateRoleLabelUniqueness } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-label-uniqueness.util';
import { validateRoleReadWritePermissionsConsistency } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-read-write-permissions-consistency.util';
import { validateRoleRequiredPropertiesAreDefined } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-required-properties-are-defined.util';
import { validateRoleUniversalIdentifierIsNotReserved } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-universal-identifier-is-not-reserved.util';

// TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
const ROLE_WIDE_RECORD_PERMISSION_KEYS: string[] = [
  'canReadAllObjectRecords',
  'canCreateAllObjectRecords',
  'canUpdateAllObjectRecords',
  'canSoftDeleteAllObjectRecords',
  'canDestroyAllObjectRecords',
  'updatedAt',
];

@Injectable()
export class FlatRoleValidatorService {
  public validateFlatRoleCreation({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRoleMaps: optimisticFlatRoleMaps,
    },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.role
  >): FailedFlatEntityValidation<'role', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
        label: flatEntityToValidate.label,
      },
      metadataName: 'role',
      type: 'create',
    });

    const existingRoles = Object.values(
      optimisticFlatRoleMaps.byUniversalIdentifier,
    ).filter(isDefined);

    validationResult.errors.push(
      ...validateRoleRequiredPropertiesAreDefined({
        flatRole: flatEntityToValidate,
      }),
    );

    validationResult.errors.push(
      ...validateRoleBelongsToCallerApplication({
        referencedRole: flatEntityToValidate,
        buildOptions,
      }),
    );

    validationResult.errors.push(
      ...validateRoleUniversalIdentifierIsNotReserved({
        flatRole: flatEntityToValidate,
        buildOptions,
      }),
    );

    validationResult.errors.push(
      ...validateRoleLabelUniqueness({
        label: flatEntityToValidate.label,
        existingFlatRoles: existingRoles,
      }),
    );

    validationResult.errors.push(
      ...getMarketplaceApplicationRoleAssignabilityErrors({
        flatRole: flatEntityToValidate,
        buildOptions,
      }),
    );

    validationResult.errors.push(
      ...validateRoleReadWritePermissionsConsistency({
        flatRole: flatEntityToValidate,
      }),
    );

    return validationResult;
  }

  public validateFlatRoleDeletion({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRoleMaps: optimisticFlatRoleMaps,
      flatRoleTargetMaps,
    },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.role
  >): FailedFlatEntityValidation<'role', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
        label: flatEntityToValidate.label,
      },
      metadataName: 'role',
      type: 'delete',
    });

    const existingRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatEntityToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatRoleMaps,
    });

    if (!isDefined(existingRole)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.ROLE_NOT_FOUND,
        message: t`Role not found`,
        userFriendlyMessage: msg`Role not found`,
      });

      return validationResult;
    }

    validationResult.errors.push(
      ...getRoleNotEditableErrors({
        flatRole: existingRole,
        flatRoleTargetMaps,
        buildOptions,
      }),
    );

    validationResult.errors.push(
      ...validateRoleBelongsToCallerApplication({
        referencedRole: existingRole,
        buildOptions,
      }),
    );

    if (
      !buildOptions.isSystemBuild &&
      existingRole.universalIdentifier === MEMBER_ROLE_UNIVERSAL_IDENTIFIER
    ) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.MEMBER_ROLE_CANNOT_BE_DELETED,
        message: PermissionsExceptionMessage.MEMBER_ROLE_CANNOT_BE_DELETED,
        userFriendlyMessage: msg`The Member role cannot be deleted.`,
      });
    }

    return validationResult;
  }

  public validateFlatRoleUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRoleMaps: optimisticFlatRoleMaps,
      flatRoleTargetMaps,
    },
    additionalCacheDataMaps: { featureFlagsMap },
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.role
  >): FailedFlatEntityValidation<'role', 'update'> {
    const fromFlatRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatRoleMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'role',
      type: 'update',
    });

    if (!isDefined(fromFlatRole)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.ROLE_NOT_FOUND,
        message: t`Role not found`,
        userFriendlyMessage: msg`Role not found`,
      });

      return validationResult;
    }

    // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
    const isRoleWideRecordPermissionsUpdate = Object.keys(
      flatEntityUpdate,
    ).every((key) => ROLE_WIDE_RECORD_PERMISSION_KEYS.includes(key));

    const isRoleWideAccessUpdate = Object.keys(flatEntityUpdate).every(
      (key) =>
        ROLE_WIDE_RECORD_PERMISSION_KEYS.includes(key) ||
        ROLE_WIDE_ACCESS_KEYS.some((accessKey) => accessKey === key),
    );

    const editableGrant = findEditableApplicationGrant({
      flatRole: fromFlatRole,
      flatRoleMaps: optimisticFlatRoleMaps,
      flatRoleTargetMaps,
      featureFlagsMap,
      buildOptions,
    });

    validationResult.errors.push(
      ...getRoleNotEditableErrors({
        flatRole: fromFlatRole,
        flatRoleTargetMaps,
        buildOptions,
        isRecordPermissionsChange: isRoleWideRecordPermissionsUpdate,
        isEditableGrantChange:
          isDefined(editableGrant) && isRoleWideAccessUpdate,
      }),
    );

    if (isDefined(editableGrant)) {
      validationResult.errors.push(
        ...getGrantRoleRequestedMinimumErrors({
          requestedFlatRole: editableGrant.requestedFlatRole,
          fromRoleRecordsSwitches: fromFlatRole,
          toRoleRecordsSwitches: { ...fromFlatRole, ...flatEntityUpdate },
        }),
        ...getGrantRoleRequestedAccessSwitchErrors({
          requestedFlatRole: editableGrant.requestedFlatRole,
          fromRoleAccessSwitches: fromFlatRole,
          toRoleAccessSwitches: { ...fromFlatRole, ...flatEntityUpdate },
        }),
      );
    }

    validationResult.errors.push(
      ...validateRoleBelongsToCallerApplication({
        referencedRole: fromFlatRole,
        buildOptions,
      }),
    );

    const toFlatRole = {
      ...fromFlatRole,
      ...flatEntityUpdate,
    };

    validationResult.errors.push(
      ...getMarketplaceApplicationRoleAssignabilityErrors({
        flatRole: toFlatRole,
        fromFlatRole,
        buildOptions,
      }),
    );

    validationResult.errors.push(
      ...validateRoleRequiredPropertiesAreDefined({
        flatRole: toFlatRole,
      }),
    );

    const flatRoleLabelUpdate = flatEntityUpdate.label;

    if (isDefined(flatRoleLabelUpdate)) {
      const existingRoles = Object.values(
        optimisticFlatRoleMaps.byUniversalIdentifier,
      ).filter(isDefined);

      validationResult.errors.push(
        ...validateRoleLabelUniqueness({
          label: flatRoleLabelUpdate,
          existingFlatRoles: existingRoles,
        }),
      );
    }

    validationResult.errors.push(
      ...validateRoleReadWritePermissionsConsistency({
        flatRole: toFlatRole,
      }),
    );

    return validationResult;
  }
}
