import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { ViewFilterExceptionCode } from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { getInvalidViewFilterValueAndSelectOptionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-and-select-option-errors.util';
import { getIncompatibleViewFilterOperandError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-incompatible-view-filter-operand-error.util';
import { getViewFilterGroupMapsToValidateAgainst } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-view-filter-group-maps-to-validate-against.util';
import { validateFlatViewFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-filter-field-path.util';

export const validateFlatViewFilterCreation = ({
  flatEntityToValidate: flatViewFilterToValidate,
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
    flatViewFilterMaps: optimisticFlatViewFilterMaps,
    flatViewMaps,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    flatViewFilterGroupMaps,
  },
  buildOptions,
}: UniversalFlatEntityValidationArgs<
  typeof ALL_METADATA_NAME.viewFilter
>): FailedFlatEntityValidation<'viewFilter', 'create'> => {
  const validationResult = getEmptyFlatEntityValidationError({
    flatEntityMinimalInformation: {
      universalIdentifier: flatViewFilterToValidate.universalIdentifier,
    },
    metadataName: 'viewFilter',
    type: 'create',
  });

  const existingViewFilter = findFlatEntityByUniversalIdentifier({
    universalIdentifier: flatViewFilterToValidate.universalIdentifier,
    flatEntityMaps: optimisticFlatViewFilterMaps,
  });

  if (isDefined(existingViewFilter)) {
    validationResult.errors.push({
      code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
      message: t`View filter with this universal identifier already exists`,
      userFriendlyMessage: msg`View filter already exists`,
    });
  }

  const referencedView = findFlatEntityByUniversalIdentifier({
    universalIdentifier: flatViewFilterToValidate.viewUniversalIdentifier,
    flatEntityMaps: flatViewMaps,
  });

  if (!isDefined(referencedView)) {
    validationResult.errors.push({
      code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
      message: t`View not found`,
      userFriendlyMessage: msg`View not found`,
    });
  }

  const referencedFieldMetadata = findFlatEntityByUniversalIdentifier({
    universalIdentifier:
      flatViewFilterToValidate.fieldMetadataUniversalIdentifier,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (!isDefined(referencedFieldMetadata)) {
    validationResult.errors.push({
      code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
      message: t`Field metadata not found`,
      userFriendlyMessage: msg`Field metadata not found`,
    });
  } else {
    if (isDefined(referencedView)) {
      validationResult.errors.push(
        ...validateFlatViewFilterFieldPath({
          flatViewFilter: flatViewFilterToValidate,
          flatFieldMetadata: referencedFieldMetadata,
          objectMetadataUniversalIdentifier:
            referencedView.objectMetadataUniversalIdentifier,
          flatFieldMetadataMaps,
        }),
      );
    }

    let relationTargetFieldType: FieldMetadataType | undefined;

    if (
      isDefined(
        flatViewFilterToValidate.relationTargetFieldMetadataUniversalIdentifier,
      )
    ) {
      const relationTargetFieldMetadata = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          flatViewFilterToValidate.relationTargetFieldMetadataUniversalIdentifier,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      relationTargetFieldType = relationTargetFieldMetadata?.type;
    }

    const incompatibleOperandError = getIncompatibleViewFilterOperandError({
      operand: flatViewFilterToValidate.operand,
      fieldType: referencedFieldMetadata.type,
      subFieldName: flatViewFilterToValidate.subFieldName,
      relationTargetFieldType,
    });

    if (isDefined(incompatibleOperandError)) {
      validationResult.errors.push(incompatibleOperandError);
    }

    validationResult.errors.push(
      ...getInvalidViewFilterValueAndSelectOptionErrors({
        operand: flatViewFilterToValidate.operand,
        value: flatViewFilterToValidate.value,
        fieldType: referencedFieldMetadata.type,
        subFieldName: flatViewFilterToValidate.subFieldName,
        relationTargetFieldType,
        selectOptionFlatFieldMetadata: referencedFieldMetadata,
        flatFieldMetadataOptionMaps,
      }),
    );
  }

  if (isDefined(flatViewFilterToValidate.viewFilterGroupUniversalIdentifier)) {
    const referencedViewFilterGroup = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatViewFilterToValidate.viewFilterGroupUniversalIdentifier,
      flatEntityMaps: getViewFilterGroupMapsToValidateAgainst({
        flatEntityMaps: flatViewFilterGroupMaps,
        buildOptions,
      }),
    });

    if (!isDefined(referencedViewFilterGroup)) {
      validationResult.errors.push({
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`View filter group not found`,
        userFriendlyMessage: msg`View filter group not found`,
      });
    } else if (
      referencedViewFilterGroup.viewUniversalIdentifier !==
      flatViewFilterToValidate.viewUniversalIdentifier
    ) {
      validationResult.errors.push({
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`View filter group must belong to the same view`,
        userFriendlyMessage: msg`View filter group must belong to the same view`,
      });
    }
  }

  return validationResult;
};
