import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { getApplicationKind } from 'twenty-shared/application';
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
import { getRoleNotEditableErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-role-not-editable-errors.util';
import { validateRoleBelongsToCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-belongs-to-caller-application.util';

@Injectable()
export class FlatRoleApplicationValidatorService {
  validateFlatRoleApplicationCreation({
    flatEntityToValidate: flatRoleApplicationToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatRoleApplicationMaps: optimisticFlatRoleApplicationMaps,
      flatRoleMaps,
    },
    buildOptions,
  }: Pick<
    UniversalFlatEntityValidationArgs<typeof ALL_METADATA_NAME.roleApplication>,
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
        flatRoleMaps,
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
    },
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
        flatRoleMaps,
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
    },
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
      validationResult.errors.push(
        ...getRoleNotEditableErrors({ flatRole: referencedRole, buildOptions }),
      );
    }

    return validationResult;
  }

  private validateRoleAndAuthorizedApplication({
    flatRoleApplication,
    flatRoleMaps,
    buildOptions,
  }: {
    flatRoleApplication: UniversalFlatRoleApplication;
    flatRoleMaps: MetadataUniversalFlatEntityMaps<'role'>;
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
      errors.push(
        ...validateRoleBelongsToCallerApplication({
          referencedRole,
          buildOptions,
        }),
        ...getRoleNotEditableErrors({ flatRole: referencedRole, buildOptions }),
      );
    }

    const applicationKind = getApplicationKind({
      applicationUniversalIdentifier:
        flatRoleApplication.authorizedApplicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier:
        buildOptions.workspaceCustomApplicationUniversalIdentifier,
    });

    // Twenty's own flags follow the role-wide switches, never a per-application entry
    if (applicationKind === 'twentyStandard') {
      errors.push({
        code: PermissionsExceptionCode.INVALID_ARG,
        message: t`The Twenty standard application cannot have a role application entry`,
        userFriendlyMessage: msg`Twenty's own permissions are set on the role itself`,
      });
    }

    // every role reaches the workspace custom application, so an entry only sets its flags
    if (
      applicationKind === 'workspaceCustom' &&
      !flatRoleApplication.canAccessApplication
    ) {
      errors.push({
        code: PermissionsExceptionCode.INVALID_ARG,
        message: t`A role application entry cannot deny access to the workspace custom application`,
        userFriendlyMessage: msg`Every role can access the workspace's own application`,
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
