import { Injectable } from '@nestjs/common';

import { ALL_METADATA_NAME } from 'twenty-shared/metadata';

import { UniversalUpdatePageLayoutFilterAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter/types/workspace-migration-page-layout-filter-action.type';
import { WorkspaceEntityMigrationBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/services/workspace-entity-migration-builder.service';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { UniversalFlatEntityValidationReturnType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-result.type';
import { FlatPageLayoutFilterValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-filter-validator.service';

@Injectable()
export class WorkspaceMigrationPageLayoutFilterActionsBuilderService extends WorkspaceEntityMigrationBuilderService<
  typeof ALL_METADATA_NAME.pageLayoutFilter
> {
  constructor(
    private readonly flatPageLayoutFilterValidatorService: FlatPageLayoutFilterValidatorService,
  ) {
    super(ALL_METADATA_NAME.pageLayoutFilter);
  }

  protected validateFlatEntityCreation(
    args: UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.pageLayoutFilter
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.pageLayoutFilter,
    'create'
  > {
    const validationResult =
      this.flatPageLayoutFilterValidatorService.validateFlatPageLayoutFilterCreation(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { flatEntityToValidate: flatPageLayoutFilterToValidate } = args;

    return {
      status: 'success',
      action: {
        type: 'create',
        metadataName: 'pageLayoutFilter',
        flatEntities: [flatPageLayoutFilterToValidate],
      },
    };
  }

  protected validateFlatEntityDeletion(
    args: UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.pageLayoutFilter
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.pageLayoutFilter,
    'delete'
  > {
    const validationResult =
      this.flatPageLayoutFilterValidatorService.validateFlatPageLayoutFilterDeletion(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { flatEntityToValidate: flatPageLayoutFilterToValidate } = args;

    return {
      status: 'success',
      action: {
        type: 'delete',
        metadataName: 'pageLayoutFilter',
        universalIdentifier: flatPageLayoutFilterToValidate.universalIdentifier,
      },
    };
  }

  protected validateFlatEntityUpdate(
    args: FlatEntityUpdateValidationArgs<
      typeof ALL_METADATA_NAME.pageLayoutFilter
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.pageLayoutFilter,
    'update'
  > {
    const validationResult =
      this.flatPageLayoutFilterValidatorService.validateFlatPageLayoutFilterUpdate(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { universalIdentifier, flatEntityUpdate } = args;

    const updatePageLayoutFilterAction: UniversalUpdatePageLayoutFilterAction =
      {
        type: 'update',
        metadataName: 'pageLayoutFilter',
        universalIdentifier,
        update: flatEntityUpdate,
      };

    return {
      status: 'success',
      action: updatePageLayoutFilterAction,
    };
  }
}
