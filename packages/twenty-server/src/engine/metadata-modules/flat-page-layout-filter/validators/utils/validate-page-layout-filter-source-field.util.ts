import { msg, t } from '@lingui/core/macro';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isFlatFieldMetadataOfTypes } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-types.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { type PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validatePageLayoutFilterSourceField = ({
  type,
  fieldMetadataUniversalIdentifier,
  sourceFlatFieldMetadata,
  isInactiveSourceFieldAllowed,
}: {
  type: PageLayoutFilterType;
  fieldMetadataUniversalIdentifier: string | null;
  sourceFlatFieldMetadata: UniversalFlatFieldMetadata | undefined;
  isInactiveSourceFieldAllowed: boolean;
}): FlatEntityValidationError[] => {
  if (type !== 'SELECT' && isDefined(fieldMetadataUniversalIdentifier)) {
    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`A date filter cannot have a source field`,
        userFriendlyMessage: msg`Choose the date field on each widget binding`,
      },
    ];
  }

  if (type !== 'SELECT') {
    return [];
  }

  const isSourceFieldUsable =
    isDefined(sourceFlatFieldMetadata) &&
    (isInactiveSourceFieldAllowed ||
      resolveEffectiveFlatEntityProperty({
        metadataName: 'fieldMetadata',
        flatEntity: sourceFlatFieldMetadata,
        property: 'isActive',
      }));

  if (!isSourceFieldUsable) {
    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`A select filter requires an active source field`,
        userFriendlyMessage: msg`Choose the select field the filter's options come from`,
      },
    ];
  }

  if (
    !isFlatFieldMetadataOfTypes(sourceFlatFieldMetadata, [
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

  return [];
};
