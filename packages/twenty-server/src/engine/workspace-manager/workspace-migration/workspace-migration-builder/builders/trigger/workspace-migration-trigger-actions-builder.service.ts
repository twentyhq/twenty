import { Injectable } from '@nestjs/common';

import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { UniversalUpdateTriggerAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/trigger/types/workspace-migration-trigger-action.type';
import { WorkspaceEntityMigrationBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/services/workspace-entity-migration-builder.service';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { UniversalFlatEntityValidationReturnType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-result.type';
import { FlatTriggerValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-trigger-validator.service';

@Injectable()
export class WorkspaceMigrationTriggerActionsBuilderService extends WorkspaceEntityMigrationBuilderService<
  typeof ALL_METADATA_NAME.trigger
> {
  constructor(
    private readonly flatTriggerValidatorService: FlatTriggerValidatorService,
  ) {
    super(ALL_METADATA_NAME.trigger);
  }

  protected getSourceUniversalIdentifiers({
    logicFunctionUniversalIdentifier,
    agentUniversalIdentifier,
    workflowUniversalIdentifier,
  }: Pick<
    UniversalFlatTrigger,
    | 'logicFunctionUniversalIdentifier'
    | 'agentUniversalIdentifier'
    | 'workflowUniversalIdentifier'
  >): string[] {
    return [
      logicFunctionUniversalIdentifier,
      agentUniversalIdentifier,
      workflowUniversalIdentifier,
    ].filter(isDefined);
  }

  protected validateFlatEntityCreation(
    args: FlatEntityCreationValidationArgs<typeof ALL_METADATA_NAME.trigger>,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.trigger,
    'create'
  > {
    const validationResult =
      this.flatTriggerValidatorService.validateFlatTriggerCreation(args);

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { flatEntityToValidate: flatTriggerToValidate } = args;

    return {
      status: 'success',
      action: {
        type: 'create',
        metadataName: 'trigger',
        flatEntities: [flatTriggerToValidate],
      },
    };
  }

  protected validateFlatEntityDeletion(
    args: UniversalFlatEntityValidationArgs<typeof ALL_METADATA_NAME.trigger>,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.trigger,
    'delete'
  > {
    const validationResult =
      this.flatTriggerValidatorService.validateFlatTriggerDeletion(args);

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { flatEntityToValidate: flatTriggerToValidate } = args;

    return {
      status: 'success',
      action: {
        type: 'delete',
        metadataName: 'trigger',
        universalIdentifier: flatTriggerToValidate.universalIdentifier,
      },
    };
  }

  protected validateFlatEntityUpdate(
    args: FlatEntityUpdateValidationArgs<typeof ALL_METADATA_NAME.trigger>,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.trigger,
    'update'
  > {
    const validationResult =
      this.flatTriggerValidatorService.validateFlatTriggerUpdate(args);

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { universalIdentifier, flatEntityUpdate } = args;

    const updateTriggerAction: UniversalUpdateTriggerAction = {
      type: 'update',
      metadataName: 'trigger',
      universalIdentifier,
      update: flatEntityUpdate,
    };

    return {
      status: 'success',
      action: updateTriggerAction,
    };
  }
}
