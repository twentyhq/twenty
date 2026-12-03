import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import {
  fromArrayToUniqueKeyRecord,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { buildPageLayoutFilterBindingValidationError } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/build-page-layout-filter-binding-validation-error.util';
import { getIncompatiblePageLayoutFilterBindingsForUpdatedWidgets } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/get-incompatible-page-layout-filter-bindings-for-updated-widgets.util';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { dispatchIsActiveUpdateToAuthoredOverride } from 'src/engine/metadata-modules/overrides/utils/dispatch-is-active-update-to-authored-override.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import {
  type ValidateAndBuildArgs,
  WorkspaceEntityMigrationBuilderService,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/services/workspace-entity-migration-builder.service';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { type UniversalFlatEntityValidationReturnType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-result.type';

@Injectable()
export class WorkspaceMigrationPageLayoutFilterBindingActionsBuilderService extends WorkspaceEntityMigrationBuilderService<'pageLayoutFilterBinding'> {
  constructor() {
    super('pageLayoutFilterBinding');
  }

  async buildDeactivationActionsForUpdatedWidgets({
    updatedWidgets,
    ...buildArgs
  }: Omit<ValidateAndBuildArgs<'pageLayoutFilterBinding'>, 'from' | 'to'> & {
    updatedWidgets: OrchestratorActionsReport['pageLayoutWidget']['update'];
  }) {
    const bindingsToDeactivate =
      getIncompatiblePageLayoutFilterBindingsForUpdatedWidgets({
        flatEntityMaps: buildArgs.dependencyOptimisticFlatEntityMaps,
        updatedWidgets,
      });

    if (!isNonEmptyArray(bindingsToDeactivate)) {
      return;
    }

    const { workspaceCustomApplicationUniversalIdentifier } =
      buildArgs.buildOptions;
    const deactivatedBindings = bindingsToDeactivate.map((binding) =>
      dispatchIsActiveUpdateToAuthoredOverride({
        metadataName: 'pageLayoutFilterBinding',
        flatEntity: binding,
        isActive: false,
        authorUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
      }),
    );

    return this.validateAndBuild({
      ...buildArgs,
      from: {
        byUniversalIdentifier: fromArrayToUniqueKeyRecord({
          array: bindingsToDeactivate,
          uniqueKey: 'universalIdentifier',
        }),
      },
      to: {
        byUniversalIdentifier: fromArrayToUniqueKeyRecord({
          array: deactivatedBindings,
          uniqueKey: 'universalIdentifier',
        }),
      },
    });
  }

  protected validateFlatEntityCreation({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
  }: UniversalFlatEntityValidationArgs<'pageLayoutFilterBinding'>): UniversalFlatEntityValidationReturnType<
    'pageLayoutFilterBinding',
    'create'
  > {
    const error = validatePageLayoutFilterBindingTarget({
      binding: flatEntityToValidate,
      flatEntityMaps: optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    });

    if (isDefined(error)) {
      return {
        status: 'fail',
        type: 'create',
        metadataName: 'pageLayoutFilterBinding',
        flatEntityMinimalInformation: {
          universalIdentifier: flatEntityToValidate.universalIdentifier,
        },
        errors: [error],
      };
    }

    return {
      status: 'success',
      action: {
        type: 'create',
        metadataName: 'pageLayoutFilterBinding',
        flatEntity: flatEntityToValidate,
      },
    };
  }

  protected validateFlatEntityDeletion({
    flatEntityToValidate,
  }: UniversalFlatEntityValidationArgs<'pageLayoutFilterBinding'>): UniversalFlatEntityValidationReturnType<
    'pageLayoutFilterBinding',
    'delete'
  > {
    return {
      status: 'success',
      action: {
        type: 'delete',
        metadataName: 'pageLayoutFilterBinding',
        universalIdentifier: flatEntityToValidate.universalIdentifier,
      },
    };
  }

  protected validateFlatEntityUpdate(
    args: FlatEntityUpdateValidationArgs<'pageLayoutFilterBinding'>,
  ): UniversalFlatEntityValidationReturnType<
    'pageLayoutFilterBinding',
    'update'
  > {
    const { universalIdentifier, flatEntityUpdate } = args;
    const error = this.getUpdateValidationError(args);

    if (isDefined(error)) {
      return {
        status: 'fail',
        type: 'update',
        metadataName: 'pageLayoutFilterBinding',
        flatEntityMinimalInformation: { universalIdentifier },
        errors: [error],
      };
    }

    return {
      status: 'success',
      action: {
        type: 'update',
        metadataName: 'pageLayoutFilterBinding',
        universalIdentifier,
        update: flatEntityUpdate,
      },
    };
  }

  private getUpdateValidationError({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
  }: Pick<
    FlatEntityUpdateValidationArgs<'pageLayoutFilterBinding'>,
    | 'universalIdentifier'
    | 'flatEntityUpdate'
    | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  >): FlatEntityValidationError | undefined {
    const binding =
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps
        .flatPageLayoutFilterBindingMaps.byUniversalIdentifier[
        universalIdentifier
      ];

    if (!isDefined(binding)) {
      return buildPageLayoutFilterBindingValidationError(
        msg`Filter binding not found`,
      );
    }

    const nextBinding = { ...binding, ...flatEntityUpdate };

    if (
      nextBinding.pageLayoutFilterUniversalIdentifier !==
        binding.pageLayoutFilterUniversalIdentifier ||
      nextBinding.pageLayoutWidgetUniversalIdentifier !==
        binding.pageLayoutWidgetUniversalIdentifier
    ) {
      return buildPageLayoutFilterBindingValidationError(
        msg`A filter binding cannot be moved to another filter or widget`,
      );
    }

    if (
      !isDefined(flatEntityUpdate.fieldMetadataUniversalIdentifier) &&
      flatEntityUpdate.relationTargetFieldMetadataUniversalIdentifier ===
        undefined &&
      flatEntityUpdate.subFieldName === undefined &&
      !resolveEffectiveFlatEntityProperty({
        metadataName: 'pageLayoutFilterBinding',
        flatEntity: nextBinding,
        property: 'isActive',
      })
    ) {
      return undefined;
    }

    return validatePageLayoutFilterBindingTarget({
      binding: nextBinding,
      flatEntityMaps: optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    });
  }
}
