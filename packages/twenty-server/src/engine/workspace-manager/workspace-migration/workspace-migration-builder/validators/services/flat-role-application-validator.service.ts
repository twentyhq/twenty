import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';
import {
  type FailedFlatEntityValidation,
  type FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';
import { type FeatureFlagMap } from 'src/engine/core-modules/feature-flag/interfaces/feature-flag-map.interface';
import { findEditableApplicationGrant } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-editable-application-grant.util';
import { getGrantRoleRequestedApplicationAccessErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-grant-role-requested-application-access-errors.util';
import { getRoleNotEditableErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-role-not-editable-errors.util';
import { validateRoleBelongsToCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-belongs-to-caller-application.util';

@Injectable()
export class FlatRoleApplicationValidatorService {
  validateFlatRoleApplicationCreation({
    flatEntityToValidate: flatRoleApplicationToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRoleApplicationMaps: optimisticFlatRoleApplicationMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    },
    additionalCacheDataMaps: { featureFlagsMap },
    buildOptions,
  }: Pick<
    UniversalFlatEntityValidationArgs<typeof ALL_METADATA_NAME.roleApplication>,
    | 'additionalCacheDataMaps'
    | 'buildOptions'
    | 'flatEntityToValidate'
    | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  >): FailedFlatEntityValidation<'roleApplication', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatRoleApplicationToValidate.universalIdentifier,
        roleUniversalIdentifier:
          flatRoleApplicationToValidate.roleUniversalIdentifier,
        authorizedApplicationUniversalIdentifier:
          flatRoleApplicationToValidate.authorizedApplicationUniversalIdentifier,
      },
      metadataName: 'roleApplication',
      type: 'create',
    });

    const existingByUniversalIdentifier = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatRoleApplicationToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatRoleApplicationMaps,
    });

    if (isDefined(existingByUniversalIdentifier)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Role application with universal identifier ${flatRoleApplicationToValidate.universalIdentifier} already exists`,
        userFriendlyMessage: msg`Role application already exists`,
      });
    }

    validationResult.errors.push(
      ...this.validateRoleAndAuthorizedApplication({
        flatRoleApplication: flatRoleApplicationToValidate,
        fromFlatRoleApplication: undefined,
        flatRoleApplicationMaps: optimisticFlatRoleApplicationMaps,
        flatRoleMaps,
        flatRoleTargetMaps,
        featureFlagsMap,
        buildOptions,
      }),
    );

    return validationResult;
  }

  validateFlatRoleApplicationUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRoleApplicationMaps: optimisticFlatRoleApplicationMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    },
    additionalCacheDataMaps: { featureFlagsMap },
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.roleApplication
  >): FailedFlatEntityValidation<'roleApplication', 'update'> {
    const existingFlatRoleApplication = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatRoleApplicationMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'roleApplication',
      type: 'update',
    });

    if (!isDefined(existingFlatRoleApplication)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Role application to update not found`,
        userFriendlyMessage: msg`Role application not found`,
      });

      return validationResult;
    }

    validationResult.errors.push(
      ...this.validateRoleAndAuthorizedApplication({
        flatRoleApplication: {
          ...existingFlatRoleApplication,
          ...flatEntityUpdate,
        },
        fromFlatRoleApplication: existingFlatRoleApplication,
        flatRoleApplicationMaps: optimisticFlatRoleApplicationMaps,
        flatRoleMaps,
        flatRoleTargetMaps,
        featureFlagsMap,
        buildOptions,
      }),
    );

    return validationResult;
  }

  validateFlatRoleApplicationDeletion({
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRoleApplicationMaps: optimisticFlatRoleApplicationMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    },
    additionalCacheDataMaps: { featureFlagsMap },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.roleApplication
  >): FailedFlatEntityValidation<'roleApplication', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'roleApplication',
      type: 'delete',
    });

    const existingFlatRoleApplication = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatRoleApplicationMaps,
    });

    if (!isDefined(existingFlatRoleApplication)) {
      validationResult.errors.push({
        code: PermissionsExceptionCode.INVALID_SETTING,
        message: t`Role application to delete not found`,
        userFriendlyMessage: msg`Role application not found`,
      });

      return validationResult;
    }

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier: existingFlatRoleApplication.roleUniversalIdentifier,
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
          isEditableGrantChange: isDefined(editableGrant),
        }),
        ...getGrantRoleRequestedApplicationAccessErrors({
          requestedFlatRole: editableGrant?.requestedFlatRole,
          flatRoleApplicationMaps: optimisticFlatRoleApplicationMaps,
          grantFlatRole: referencedRole,
          authorizedApplicationUniversalIdentifier:
            existingFlatRoleApplication.authorizedApplicationUniversalIdentifier,
          fromAccess: existingFlatRoleApplication,
          toAccess: undefined,
        }),
      );
    }

    return validationResult;
  }

  private validateRoleAndAuthorizedApplication({
    flatRoleApplication,
    fromFlatRoleApplication,
    flatRoleApplicationMaps,
    flatRoleMaps,
    flatRoleTargetMaps,
    featureFlagsMap,
    buildOptions,
  }: {
    flatRoleApplication: UniversalFlatRoleApplication;
    fromFlatRoleApplication: UniversalFlatRoleApplication | undefined;
    flatRoleApplicationMaps: MetadataUniversalFlatEntityMaps<'roleApplication'>;
    flatRoleMaps: MetadataUniversalFlatEntityMaps<'role'>;
    flatRoleTargetMaps: MetadataUniversalFlatEntityMaps<'roleTarget'>;
    featureFlagsMap: FeatureFlagMap;
    buildOptions: WorkspaceMigrationValidationBuildOptions;
  }): FlatEntityValidationError[] {
    const errors: FlatEntityValidationError[] = [];

    const referencedRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatRoleApplication.roleUniversalIdentifier,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(referencedRole)) {
      errors.push({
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

      errors.push(
        ...validateRoleBelongsToCallerApplication({
          referencedRole,
          buildOptions,
        }),
        ...getRoleNotEditableErrors({
          flatRole: referencedRole,
          flatRoleTargetMaps,
          buildOptions,
          isEditableGrantChange: isDefined(editableGrant),
        }),
        ...getGrantRoleRequestedApplicationAccessErrors({
          requestedFlatRole: editableGrant?.requestedFlatRole,
          flatRoleApplicationMaps,
          grantFlatRole: referencedRole,
          authorizedApplicationUniversalIdentifier:
            flatRoleApplication.authorizedApplicationUniversalIdentifier,
          fromAccess: fromFlatRoleApplication,
          toAccess: flatRoleApplication,
        }),
      );
    }

    // Twenty's own flags follow the role-wide switches, never a per-application entry
    if (
      flatRoleApplication.authorizedApplicationUniversalIdentifier ===
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
    ) {
      errors.push({
        code: PermissionsExceptionCode.INVALID_ARG,
        message: t`The Twenty standard application cannot have a role application entry`,
        userFriendlyMessage: msg`Twenty's own permissions are set on the role itself`,
      });
    }

    const authorizedFlatApplication =
      findActiveFlatApplicationByUniversalIdentifier(
        buildOptions.flatApplicationMaps,
        flatRoleApplication.authorizedApplicationUniversalIdentifier,
      );

    if (!isDefined(authorizedFlatApplication)) {
      errors.push({
        code: PermissionsExceptionCode.INVALID_ARG,
        message: t`Authorized application not found`,
        userFriendlyMessage: msg`This application is not installed in the workspace`,
      });
    }

    return errors;
  }
}
