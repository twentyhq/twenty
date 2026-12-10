import { msg, t } from '@lingui/core/macro';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { isFlatFieldMetadataOfTypes } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-types.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getInvalidViewFilterSelectOptionError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-select-option-error.util';

export const validatePageLayoutFilterSourceField = ({
  filter: { type, fieldMetadataUniversalIdentifier, defaultValue },
  flatEntityMaps: { flatFieldMetadataMaps, flatFieldMetadataOptionMaps },
}: {
  filter: Pick<
    UniversalFlatPageLayoutFilter,
    'type' | 'fieldMetadataUniversalIdentifier' | 'defaultValue'
  >;
  flatEntityMaps: Pick<
    MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'pageLayoutFilter'>,
    'flatFieldMetadataMaps' | 'flatFieldMetadataOptionMaps'
  >;
}): FlatEntityValidationError[] => {
  if (type !== 'SELECT') {
    return isDefined(fieldMetadataUniversalIdentifier)
      ? [
          {
            code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
            message: t`A date filter cannot have a source field`,
            userFriendlyMessage: msg`Choose the date field on each widget binding`,
          },
        ]
      : [];
  }

  const sourceField = isDefined(fieldMetadataUniversalIdentifier)
    ? findFlatEntityByUniversalIdentifier({
        universalIdentifier: fieldMetadataUniversalIdentifier,
        flatEntityMaps: flatFieldMetadataMaps,
      })
    : undefined;

  if (
    !isDefined(sourceField) ||
    !resolveEffectiveFlatEntityProperty({
      metadataName: 'fieldMetadata',
      flatEntity: sourceField,
      property: 'isActive',
    })
  ) {
    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`A select filter requires an active source field`,
        userFriendlyMessage: msg`Choose the select field the filter's options come from`,
      },
    ];
  }

  if (
    !isFlatFieldMetadataOfTypes(sourceField, [
      FieldMetadataType.SELECT,
      FieldMetadataType.MULTI_SELECT,
    ])
  ) {
    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`A select filter source field must be a select or multi-select field`,
        userFriendlyMessage: msg`Choose a select or multi-select field`,
      },
    ];
  }

  if (!isDefined(defaultValue)) {
    return [];
  }

  const invalidOptionError = getInvalidViewFilterSelectOptionError({
    referencedFieldMetadata: sourceField,
    flatFieldMetadataOptionMaps,
    operand: defaultValue.operand,
    value: defaultValue.value,
  });

  return isDefined(invalidOptionError)
    ? [
        {
          ...invalidOptionError,
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        },
      ]
    : [];
};
