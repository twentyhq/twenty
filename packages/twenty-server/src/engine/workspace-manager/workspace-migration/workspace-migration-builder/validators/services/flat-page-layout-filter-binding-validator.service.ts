import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { buildPageLayoutFilterBindingValidationError } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/build-page-layout-filter-binding-validation-error.util';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import {
  type FailedFlatEntityValidation,
  type FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

@Injectable()
export class FlatPageLayoutFilterBindingValidatorService {
  public validateCreation({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
  }: UniversalFlatEntityValidationArgs<'pageLayoutFilterBinding'>): FailedFlatEntityValidation<
    'pageLayoutFilterBinding',
    'create'
  > {
    const error = validatePageLayoutFilterBindingTarget({
      binding: flatEntityToValidate,
      flatEntityMaps: optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    });

    return {
      type: 'create',
      metadataName: 'pageLayoutFilterBinding',
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
      },
      errors: isDefined(error) ? [error] : [],
    };
  }

  public validateDeletion({
    flatEntityToValidate,
  }: UniversalFlatEntityValidationArgs<'pageLayoutFilterBinding'>): FailedFlatEntityValidation<
    'pageLayoutFilterBinding',
    'delete'
  > {
    return {
      type: 'delete',
      metadataName: 'pageLayoutFilterBinding',
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
      },
      errors: [],
    };
  }

  public validateUpdate(
    args: FlatEntityUpdateValidationArgs<'pageLayoutFilterBinding'>,
  ): FailedFlatEntityValidation<'pageLayoutFilterBinding', 'update'> {
    const error = this.getUpdateValidationError(args);

    return {
      type: 'update',
      metadataName: 'pageLayoutFilterBinding',
      flatEntityMinimalInformation: {
        universalIdentifier: args.universalIdentifier,
      },
      errors: isDefined(error) ? [error] : [],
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
