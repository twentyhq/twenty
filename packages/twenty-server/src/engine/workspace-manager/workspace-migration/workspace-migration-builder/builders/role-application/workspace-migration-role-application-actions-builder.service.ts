import { Injectable } from '@nestjs/common';

import { ALL_METADATA_NAME } from 'twenty-shared/metadata';

import { WorkspaceEntityMigrationBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/services/workspace-entity-migration-builder.service';
import { UniversalUpdateRoleApplicationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-application/types/workspace-migration-role-application-action.type';
import { FlatRoleApplicationValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-application-validator.service';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { UniversalFlatEntityValidationReturnType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-result.type';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';

@Injectable()
export class WorkspaceMigrationRoleApplicationActionsBuilderService extends WorkspaceEntityMigrationBuilderService<
  typeof ALL_METADATA_NAME.roleApplication
> {
  constructor(
    private readonly flatRoleApplicationValidatorService: FlatRoleApplicationValidatorService,
  ) {
    super(ALL_METADATA_NAME.roleApplication);
  }

  protected validateFlatEntityCreation(
    args: UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.roleApplication
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.roleApplication,
    'create'
  > {
    const validationResult =
      this.flatRoleApplicationValidatorService.validateFlatRoleApplicationCreation(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { flatEntityToValidate: flatRoleApplicationToValidate } = args;

    return {
      status: 'success',
      action: {
        type: 'create',
        metadataName: 'roleApplication',
        flatEntities: [flatRoleApplicationToValidate],
      },
    };
  }

  protected validateFlatEntityDeletion(
    args: UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.roleApplication
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.roleApplication,
    'delete'
  > {
    const validationResult =
      this.flatRoleApplicationValidatorService.validateFlatRoleApplicationDeletion(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { flatEntityToValidate: flatRoleApplicationToValidate } = args;

    return {
      status: 'success',
      action: {
        type: 'delete',
        metadataName: 'roleApplication',
        universalIdentifier: flatRoleApplicationToValidate.universalIdentifier,
      },
    };
  }

  protected validateFlatEntityUpdate(
    args: FlatEntityUpdateValidationArgs<
      typeof ALL_METADATA_NAME.roleApplication
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.roleApplication,
    'update'
  > {
    const validationResult =
      this.flatRoleApplicationValidatorService.validateFlatRoleApplicationUpdate(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { universalIdentifier, flatEntityUpdate } = args;

    const updateRoleApplicationAction: UniversalUpdateRoleApplicationAction = {
      type: 'update',
      metadataName: 'roleApplication',
      universalIdentifier,
      update: flatEntityUpdate,
    };

    return {
      status: 'success',
      action: updateRoleApplicationAction,
    };
  }
}
