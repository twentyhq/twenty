import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { validatePageLayoutFilterSourceField } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-source-field.util';
import { validatePageLayoutFilterTargetObject } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-target-object.util';
import { validatePageLayoutFilterValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-value.util';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validatePageLayoutFilterSourcesAndDefaultValue = ({
  flatPageLayoutFilter: {
    type,
    fieldMetadataUniversalIdentifier,
    targetObjectMetadataUniversalIdentifier,
    defaultValue,
  },
  flatEntityMaps: {
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    flatObjectMetadataMaps,
  },
  isInactiveSourceFieldAllowed,
  isInactiveTargetObjectAllowed,
  shouldCheckDefaultValueAgainstSources,
}: {
  flatPageLayoutFilter: Pick<
    UniversalFlatPageLayoutFilter,
    | 'type'
    | 'fieldMetadataUniversalIdentifier'
    | 'targetObjectMetadataUniversalIdentifier'
    | 'defaultValue'
  >;
  flatEntityMaps: Pick<
    MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'pageLayoutFilter'>,
    | 'flatFieldMetadataMaps'
    | 'flatFieldMetadataOptionMaps'
    | 'flatObjectMetadataMaps'
  >;
  isInactiveSourceFieldAllowed: boolean;
  isInactiveTargetObjectAllowed: boolean;
  shouldCheckDefaultValueAgainstSources: boolean;
}): FlatEntityValidationError[] => {
  const sourceFlatFieldMetadata = isDefined(fieldMetadataUniversalIdentifier)
    ? findFlatEntityByUniversalIdentifier({
        universalIdentifier: fieldMetadataUniversalIdentifier,
        flatEntityMaps: flatFieldMetadataMaps,
      })
    : undefined;
  const targetFlatObjectMetadata = isDefined(
    targetObjectMetadataUniversalIdentifier,
  )
    ? findFlatEntityByUniversalIdentifier({
        universalIdentifier: targetObjectMetadataUniversalIdentifier,
        flatEntityMaps: flatObjectMetadataMaps,
      })
    : undefined;

  return [
    ...validatePageLayoutFilterSourceField({
      type,
      fieldMetadataUniversalIdentifier,
      sourceFlatFieldMetadata,
      isInactiveSourceFieldAllowed,
    }),
    ...validatePageLayoutFilterTargetObject({
      type,
      targetObjectMetadataUniversalIdentifier,
      targetFlatObjectMetadata,
      isInactiveTargetObjectAllowed,
    }),
    ...validatePageLayoutFilterValue({
      type,
      filterValue: defaultValue,
      targetFlatObjectMetadata,
      ...(shouldCheckDefaultValueAgainstSources
        ? { sourceFlatFieldMetadata }
        : {}),
      flatFieldMetadataOptionMaps,
    }),
  ];
};
