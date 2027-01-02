import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { ViewType } from 'twenty-shared/types';
import { isDefined, isWidgetViewType } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-universal-identifier-in-universal-flat-entity-maps-or-throw.util';
import { isViewFieldInLowestPosition } from 'src/engine/metadata-modules/flat-view-field/utils/is-view-field-in-lowest-position.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';
import {
  FailedFlatEntityValidation,
  FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { validateFlatViewFieldGroupBelongsToView } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-field-group-belongs-to-view.util';
import { validateFlatViewFieldLabel } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-field-label.util';
import { validateFlatViewFieldRelationAggregate } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-field-relation-aggregate.util';
import { validateFlatViewFieldRelationScope } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-field-relation-scope.util';
import { validateFlatViewFieldRelationScopeNotOverridden } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-field-relation-scope-not-overridden.util';
import { validateFlatViewFieldRelationTarget } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-field-relation-target.util';
import { validateFlatViewFieldRelationTargetNotOverridden } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-field-relation-target-not-overridden.util';
import { validateLabelIdentifierFieldMetadataIdFlatViewField } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-label-identifier-field-metadata-id-flat-view-field.util';
import { validatePageLayoutConditionalAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-page-layout-conditional-availability.util';
import { validateUpdatedPageLayoutConditionalAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-updated-page-layout-conditional-availability.util';

@Injectable()
export class FlatViewFieldValidatorService {
  public validateCreation(
    args: UniversalFlatEntityValidationArgs<typeof ALL_METADATA_NAME.viewField>,
  ) {
    return this.validateFlatViewFieldCreation(args);
  }

  constructor() {}

  public validateUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatViewFieldMaps: optimisticFlatViewFieldMaps,
      flatViewMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatViewFieldGroupMaps,
    },
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.viewField
  >): FailedFlatEntityValidation<'viewField', 'update'> {
    const existingFlatViewField = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatViewFieldMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'viewField',
      type: 'update',
    });

    if (!isDefined(existingFlatViewField)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field to update not found`,
        userFriendlyMessage: msg`View field to update not found`,
      });

      return validationResult;
    }

    const updatedFlatViewField = {
      ...existingFlatViewField,
      ...flatEntityUpdate,
    };

    validationResult.flatEntityMinimalInformation = {
      ...validationResult.flatEntityMinimalInformation,
      viewUniversalIdentifier: updatedFlatViewField.viewUniversalIdentifier,
      fieldMetadataUniversalIdentifier:
        updatedFlatViewField.fieldMetadataUniversalIdentifier,
    };

    validationResult.errors.push(
      ...validateFlatViewFieldRelationTargetNotOverridden({
        existingFlatViewField,
        updatedFlatViewField,
        buildOptions,
      }),
    );

    validationResult.errors.push(
      ...validateFlatViewFieldRelationScopeNotOverridden({
        existingFlatViewField,
        updatedFlatViewField,
        flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps,
        buildOptions,
      }),
    );

    validationResult.errors.push(
      ...validateFlatViewFieldLabel({
        flatViewField: updatedFlatViewField,
        buildOptions,
      }),
      ...validateFlatViewFieldGroupBelongsToView({
        flatViewField: updatedFlatViewField,
        existingFlatViewField,
        flatViewFieldGroupMaps,
        buildOptions,
      }),
    );

    const flatFieldMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        updatedFlatViewField.fieldMetadataUniversalIdentifier,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (isDefined(flatFieldMetadata)) {
      validationResult.errors.push(
        ...validateFlatViewFieldRelationTarget({
          flatViewField: updatedFlatViewField,
          flatFieldMetadata,
          flatFieldMetadataMaps,
        }),
        ...validateFlatViewFieldRelationAggregate({
          flatViewField: updatedFlatViewField,
          flatFieldMetadataMaps,
        }),
      );

      if (flatEntityUpdate.universalRelationScope !== undefined) {
        validationResult.errors.push(
          ...validateFlatViewFieldRelationScope({
            flatViewField: updatedFlatViewField,
            flatFieldMetadata,
            flatFieldMetadataMaps,
            flatFieldMetadataOptionMaps,
          }),
        );
      }
    }

    const flatView = findFlatEntityByUniversalIdentifier({
      universalIdentifier: updatedFlatViewField.viewUniversalIdentifier,
      flatEntityMaps: flatViewMaps,
      excludedUniversalIdentifiers:
        buildOptions.excludedViewReferenceUniversalIdentifiers,
    });

    if (!isDefined(flatView)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field to update parent view not found`,
        userFriendlyMessage: msg`View field to update parent view not found`,
      });

      return validationResult;
    }

    const effectiveConditionalAvailability =
      this.getEffectiveConditionalAvailability(updatedFlatViewField);

    validationResult.errors.push(
      ...this.validateConditionalAvailabilityViewType({
        flatViewField: updatedFlatViewField,
        effectiveConditionalAvailability,
        flatView,
      }),
      ...validateUpdatedPageLayoutConditionalAvailability({
        metadataName: 'viewField',
        declared: {
          conditionalAvailability: flatEntityUpdate.conditionalAvailability,
          objectMetadataUniversalIdentifier:
            flatView.objectMetadataUniversalIdentifier,
        },
        effective: {
          conditionalAvailability: effectiveConditionalAvailability,
          objectMetadataUniversalIdentifier:
            flatView.objectMetadataUniversalIdentifier,
        },
        previousEffectiveRule: this.getEffectiveConditionalAvailability(
          existingFlatViewField,
        ),
        flatEntityMaps: { flatFieldMetadataMaps },
      }),
    );

    const flatObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatView.objectMetadataUniversalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field to update parent view object not found`,
        userFriendlyMessage: msg`View field to update parent view object not found`,
      });

      return validationResult;
    }

    if (
      flatView.type !== ViewType.FIELDS_WIDGET &&
      updatedFlatViewField.isCanonical &&
      flatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier ===
        updatedFlatViewField.fieldMetadataUniversalIdentifier
    ) {
      const otherFlatViewFields =
        findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow(
          {
            universalIdentifiers: flatView.viewFieldUniversalIdentifiers.filter(
              (viewFieldUniversalIdentifier) =>
                viewFieldUniversalIdentifier !==
                updatedFlatViewField.universalIdentifier,
            ),
            flatEntityMaps: optimisticFlatViewFieldMaps,
          },
        );

      validationResult.errors.push(
        ...validateLabelIdentifierFieldMetadataIdFlatViewField({
          otherFlatViewFields,
          flatViewFieldToValidate: updatedFlatViewField,
        }),
      );
    }

    return validationResult;
  }

  public validateDeletion({
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatViewFieldMaps: optimisticFlatViewFieldMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.viewField
  >): FailedFlatEntityValidation<'viewField', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'viewField',
      type: 'delete',
    });

    const existingFlatViewField = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatViewFieldMaps,
    });

    if (!isDefined(existingFlatViewField)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field to delete not found`,
        userFriendlyMessage: msg`View field to delete not found`,
      });

      return validationResult;
    }

    return validationResult;
  }

  public validateFlatViewFieldCreation({
    flatEntityToValidate: flatViewFieldToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatViewFieldMaps: optimisticFlatViewFieldMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatViewMaps,
      flatObjectMetadataMaps,
      flatViewFieldGroupMaps,
    },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.viewField
  >): FailedFlatEntityValidation<'viewField', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatViewFieldToValidate.universalIdentifier,
        viewUniversalIdentifier:
          flatViewFieldToValidate.viewUniversalIdentifier,
        fieldMetadataUniversalIdentifier:
          flatViewFieldToValidate.fieldMetadataUniversalIdentifier,
      },
      metadataName: 'viewField',
      type: 'create',
    });

    const existingFlatViewField = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatViewFieldToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatViewFieldMaps,
    });

    if (isDefined(existingFlatViewField)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field metadata with this universal identifier already exists`,
        userFriendlyMessage: msg`View field metadata already exists`,
      });
    }

    validationResult.errors.push(
      ...validateFlatViewFieldLabel({
        flatViewField: flatViewFieldToValidate,
        buildOptions,
      }),
      ...validateFlatViewFieldGroupBelongsToView({
        flatViewField: flatViewFieldToValidate,
        flatViewFieldGroupMaps,
        buildOptions,
      }),
    );

    const flatFieldMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatViewFieldToValidate.fieldMetadataUniversalIdentifier,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(flatFieldMetadata)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`Field metadata not found`,
        userFriendlyMessage: msg`Field metadata not found`,
      });
    } else {
      validationResult.errors.push(
        ...validateFlatViewFieldRelationTarget({
          flatViewField: flatViewFieldToValidate,
          flatFieldMetadata,
          flatFieldMetadataMaps,
        }),
        ...validateFlatViewFieldRelationScope({
          flatViewField: flatViewFieldToValidate,
          flatFieldMetadata,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
        }),
        ...validateFlatViewFieldRelationAggregate({
          flatViewField: flatViewFieldToValidate,
          flatFieldMetadataMaps,
        }),
      );
    }

    const flatView = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatViewFieldToValidate.viewUniversalIdentifier,
      flatEntityMaps: flatViewMaps,
      excludedUniversalIdentifiers:
        buildOptions.excludedViewReferenceUniversalIdentifiers,
    });

    if (!isDefined(flatView)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View not found`,
        userFriendlyMessage: msg`View not found`,
      });

      return validationResult;
    }

    const effectiveConditionalAvailability =
      this.getEffectiveConditionalAvailability(flatViewFieldToValidate);

    validationResult.errors.push(
      ...this.validateConditionalAvailabilityViewType({
        flatViewField: flatViewFieldToValidate,
        effectiveConditionalAvailability,
        flatView,
      }),
      ...validatePageLayoutConditionalAvailability({
        conditionalAvailability: effectiveConditionalAvailability,
        metadataName: 'viewField',
        objectMetadataUniversalIdentifier:
          flatView.objectMetadataUniversalIdentifier,
        flatEntityMaps: { flatFieldMetadataMaps },
      }),
    );

    const otherFlatViewFields =
      findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow({
        universalIdentifiers: flatView.viewFieldUniversalIdentifiers,
        flatEntityMaps: optimisticFlatViewFieldMaps,
      });
    const equivalentExistingFlatViewFieldExists =
      flatViewFieldToValidate.isCanonical &&
      otherFlatViewFields.some(
        (flatViewField) =>
          flatViewField.isCanonical &&
          flatViewField.viewUniversalIdentifier ===
            flatViewFieldToValidate.viewUniversalIdentifier &&
          flatViewField.fieldMetadataUniversalIdentifier ===
            flatViewFieldToValidate.fieldMetadataUniversalIdentifier,
      );

    if (equivalentExistingFlatViewFieldExists) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field with same fieldMetadataUniversalIdentifier and viewUniversalIdentifier already exists`,
        userFriendlyMessage: msg`View field already exists`,
      });
    }

    const flatObjectMetadata = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: flatObjectMetadataMaps,
      universalIdentifier: flatView.objectMetadataUniversalIdentifier,
    });

    if (!isDefined(flatObjectMetadata)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field related view object metadata not found`,
        userFriendlyMessage: msg`View field related view object metadata not found`,
      });

      return validationResult;
    }

    if (
      !flatViewFieldToValidate.isCanonical &&
      isWidgetViewType(flatView.type)
    ) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`Non-canonical view fields are not supported in widget views`,
        userFriendlyMessage: msg`Extra columns are not supported here`,
      });
    }

    if (
      !flatViewFieldToValidate.isCanonical &&
      flatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier ===
        flatViewFieldToValidate.fieldMetadataUniversalIdentifier
    ) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`A non-canonical view field cannot use the label identifier field`,
        userFriendlyMessage: msg`An extra column cannot show the record name`,
      });
    }

    if (
      flatView.type !== ViewType.FIELDS_WIDGET &&
      flatViewFieldToValidate.isCanonical &&
      flatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier ===
        flatViewFieldToValidate.fieldMetadataUniversalIdentifier
    ) {
      validationResult.errors.push(
        ...validateLabelIdentifierFieldMetadataIdFlatViewField({
          flatViewFieldToValidate,
          otherFlatViewFields,
        }),
      );
    } else if (
      flatView.type !== ViewType.FIELDS_WIDGET &&
      otherFlatViewFields.some(
        (flatViewField) =>
          flatViewField.isCanonical &&
          flatViewField.fieldMetadataUniversalIdentifier ===
            flatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier,
      ) &&
      isViewFieldInLowestPosition({
        flatViewField: flatViewFieldToValidate,
        otherFlatViewFields,
      })
    ) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`View field position cannot be lower than label identifier view field position`,
        userFriendlyMessage: msg`View field position cannot be lower than label identifier view field position`,
      });
    }

    return validationResult;
  }

  private getEffectiveConditionalAvailability(
    flatViewField: UniversalFlatViewField,
  ): UniversalFlatViewField['conditionalAvailability'] {
    return resolveEffectiveUniversalFlatEntityProperty({
      metadataName: 'viewField',
      universalFlatEntity: flatViewField,
      property: 'conditionalAvailability',
    });
  }

  private validateConditionalAvailabilityViewType({
    flatViewField,
    effectiveConditionalAvailability,
    flatView,
  }: {
    flatViewField: Pick<UniversalFlatViewField, 'conditionalAvailability'>;
    effectiveConditionalAvailability: UniversalFlatViewField['conditionalAvailability'];
    flatView: Pick<UniversalFlatView, 'type'>;
  }): FlatEntityValidationError<ViewExceptionCode>[] {
    if (
      flatView.type === ViewType.FIELDS_WIDGET ||
      (!isDefined(flatViewField.conditionalAvailability) &&
        !isDefined(effectiveConditionalAvailability))
    ) {
      return [];
    }

    return [
      {
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`Visibility restrictions are only supported on view fields of a fields widget`,
        userFriendlyMessage: msg`Visibility restrictions are not supported here`,
      },
    ];
  }
}
