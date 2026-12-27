import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { ViewFilterExceptionCode } from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';
import {
  type FailedFlatEntityValidation,
  type FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { getEffectiveUniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-effective-universal-flat-entity-update.util';
import { getInvalidViewFilterValueAndSelectOptionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-and-select-option-errors.util';
import { getIncompatibleViewFilterOperandError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-incompatible-view-filter-operand-error.util';
import { getViewFilterGroupMapsToValidateAgainst } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-view-filter-group-maps-to-validate-against.util';
import { validateFlatViewFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-filter-field-path.util';

const getUpdatedFlatViewFilterErrors = ({
  flatViewFilter,
  updatedProperties,
  relatedFlatEntityMaps: {
    flatViewMaps,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    flatViewFilterGroupMaps,
  },
  buildOptions,
}: {
  flatViewFilter: MetadataUniversalFlatEntity<'viewFilter'>;
  updatedProperties: string[];
  relatedFlatEntityMaps: Pick<
    FlatEntityUpdateValidationArgs<
      typeof ALL_METADATA_NAME.viewFilter
    >['optimisticFlatEntityMapsAndRelatedFlatEntityMaps'],
    | 'flatViewMaps'
    | 'flatFieldMetadataMaps'
    | 'flatFieldMetadataOptionMaps'
    | 'flatViewFilterGroupMaps'
  >;
  buildOptions: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.viewFilter
  >['buildOptions'];
}): FlatEntityValidationError[] => {
  const errors: FlatEntityValidationError[] = [];

  const referencedFieldMetadata = findFlatEntityByUniversalIdentifier({
    universalIdentifier: flatViewFilter.fieldMetadataUniversalIdentifier,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (!isDefined(referencedFieldMetadata)) {
    errors.push({
      code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
      message: t`Field metadata not found`,
      userFriendlyMessage: msg`Field metadata not found`,
    });
  } else {
    const referencedView = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatViewFilter.viewUniversalIdentifier,
      flatEntityMaps: flatViewMaps,
    });

    if (
      isDefined(referencedView) &&
      (updatedProperties.includes('fieldMetadataUniversalIdentifier') ||
        updatedProperties.includes(
          'relationTargetFieldMetadataUniversalIdentifier',
        ) ||
        updatedProperties.includes('viewUniversalIdentifier'))
    ) {
      errors.push(
        ...validateFlatViewFilterFieldPath({
          flatViewFilter,
          flatFieldMetadata: referencedFieldMetadata,
          objectMetadataUniversalIdentifier:
            referencedView.objectMetadataUniversalIdentifier,
          flatFieldMetadataMaps,
        }),
      );
    }

    let relationTargetFieldType: FieldMetadataType | undefined;

    if (
      isDefined(flatViewFilter.relationTargetFieldMetadataUniversalIdentifier)
    ) {
      const relationTargetFieldMetadata = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          flatViewFilter.relationTargetFieldMetadataUniversalIdentifier,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      relationTargetFieldType = relationTargetFieldMetadata?.type;
    }

    const incompatibleOperandError = getIncompatibleViewFilterOperandError({
      operand: flatViewFilter.operand,
      fieldType: referencedFieldMetadata.type,
      subFieldName: flatViewFilter.subFieldName,
      relationTargetFieldType,
    });

    if (isDefined(incompatibleOperandError)) {
      errors.push(incompatibleOperandError);
    }

    if (
      updatedProperties.includes('value') ||
      updatedProperties.includes('fieldMetadataUniversalIdentifier') ||
      updatedProperties.includes('operand') ||
      updatedProperties.includes('subFieldName') ||
      updatedProperties.includes(
        'relationTargetFieldMetadataUniversalIdentifier',
      )
    ) {
      const isSelectOptionAffected =
        updatedProperties.includes('value') ||
        updatedProperties.includes('fieldMetadataUniversalIdentifier') ||
        updatedProperties.includes('operand');

      errors.push(
        ...getInvalidViewFilterValueAndSelectOptionErrors({
          operand: flatViewFilter.operand,
          value: flatViewFilter.value,
          fieldType: referencedFieldMetadata.type,
          subFieldName: flatViewFilter.subFieldName,
          relationTargetFieldType,
          selectOptionFlatFieldMetadata: isSelectOptionAffected
            ? referencedFieldMetadata
            : undefined,
          flatFieldMetadataOptionMaps,
        }),
      );
    }
  }

  if (updatedProperties.includes('value') && !isDefined(flatViewFilter.value)) {
    errors.push({
      code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
      message: t`View filter value is required`,
      userFriendlyMessage: msg`View filter value is required`,
    });
  }

  if (isDefined(flatViewFilter.viewFilterGroupUniversalIdentifier)) {
    const isJoiningViewFilterGroup =
      updatedProperties.includes('viewFilterGroupUniversalIdentifier') ||
      updatedProperties.includes('isActive');
    const referencedViewFilterGroup = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatViewFilter.viewFilterGroupUniversalIdentifier,
      flatEntityMaps: isJoiningViewFilterGroup
        ? getViewFilterGroupMapsToValidateAgainst({
            flatEntityMaps: flatViewFilterGroupMaps,
            buildOptions,
          })
        : flatViewFilterGroupMaps,
    });

    if (!isDefined(referencedViewFilterGroup)) {
      errors.push({
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`View filter group not found`,
        userFriendlyMessage: msg`View filter group not found`,
      });
    } else if (
      (updatedProperties.includes('viewFilterGroupUniversalIdentifier') ||
        updatedProperties.includes('viewUniversalIdentifier')) &&
      referencedViewFilterGroup.viewUniversalIdentifier !==
        flatViewFilter.viewUniversalIdentifier
    ) {
      errors.push({
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
        message: t`View filter group must belong to the same view`,
        userFriendlyMessage: msg`View filter group must belong to the same view`,
      });
    }
  }

  return errors;
};

export const validateFlatViewFilterUpdate = ({
  universalIdentifier,
  flatEntityUpdate,
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
  buildOptions,
}: FlatEntityUpdateValidationArgs<
  typeof ALL_METADATA_NAME.viewFilter
>): FailedFlatEntityValidation<'viewFilter', 'update'> => {
  const existingViewFilter = findFlatEntityByUniversalIdentifier({
    universalIdentifier,
    flatEntityMaps:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatViewFilterMaps,
  });

  const validationResult = getEmptyFlatEntityValidationError({
    flatEntityMinimalInformation: {
      universalIdentifier,
    },
    metadataName: 'viewFilter',
    type: 'update',
  });

  if (!isDefined(existingViewFilter)) {
    validationResult.errors.push({
      code: ViewFilterExceptionCode.VIEW_FILTER_NOT_FOUND,
      message: t`View filter not found`,
      userFriendlyMessage: msg`View filter not found`,
    });

    return validationResult;
  }

  const updatedColumns = Object.keys(flatEntityUpdate).filter(
    (property) => property !== 'universalOverrides',
  );

  if (isNonEmptyArray(updatedColumns)) {
    validationResult.errors.push(
      ...getUpdatedFlatViewFilterErrors({
        flatViewFilter: { ...existingViewFilter, ...flatEntityUpdate },
        updatedProperties: updatedColumns,
        relatedFlatEntityMaps: optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
        buildOptions,
      }),
    );
  }

  const effectiveUpdate = getEffectiveUniversalFlatEntityUpdate({
    metadataName: 'viewFilter',
    existingUniversalFlatEntity: existingViewFilter,
    flatEntityUpdate,
  });

  if (isDefined(effectiveUpdate)) {
    validationResult.errors.push(
      ...getUpdatedFlatViewFilterErrors({
        flatViewFilter: effectiveUpdate.effectiveUniversalFlatEntity,
        updatedProperties: effectiveUpdate.changedProperties,
        relatedFlatEntityMaps: optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
        buildOptions,
      }),
    );
  }

  return validationResult;
};
