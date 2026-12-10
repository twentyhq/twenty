import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { validatePageLayoutFilterValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-value.util';
import { validatePageLayoutFilterSourceField } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-source-field.util';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validatePageLayoutFilterSourceFieldAndDefaultValue = ({
  flatPageLayoutFilter: {
    type,
    fieldMetadataUniversalIdentifier,
    defaultValue,
  },
  flatEntityMaps: { flatFieldMetadataMaps, flatFieldMetadataOptionMaps },
  isInactiveSourceFieldAllowed,
  shouldCheckDefaultValueOptions,
}: {
  flatPageLayoutFilter: Pick<
    UniversalFlatPageLayoutFilter,
    'type' | 'fieldMetadataUniversalIdentifier' | 'defaultValue'
  >;
  flatEntityMaps: Pick<
    MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'pageLayoutFilter'>,
    'flatFieldMetadataMaps' | 'flatFieldMetadataOptionMaps'
  >;
  isInactiveSourceFieldAllowed: boolean;
  shouldCheckDefaultValueOptions: boolean;
}): FlatEntityValidationError[] => {
  const sourceFlatFieldMetadata = isDefined(fieldMetadataUniversalIdentifier)
    ? findFlatEntityByUniversalIdentifier({
        universalIdentifier: fieldMetadataUniversalIdentifier,
        flatEntityMaps: flatFieldMetadataMaps,
      })
    : undefined;

  return [
    ...validatePageLayoutFilterSourceField({
      type,
      fieldMetadataUniversalIdentifier,
      sourceFlatFieldMetadata,
      isInactiveSourceFieldAllowed,
    }),
    ...validatePageLayoutFilterValue({
      type,
      filterValue: defaultValue,
      sourceFlatFieldMetadata: shouldCheckDefaultValueOptions
        ? sourceFlatFieldMetadata
        : undefined,
      flatFieldMetadataOptionMaps,
    }),
  ];
};
