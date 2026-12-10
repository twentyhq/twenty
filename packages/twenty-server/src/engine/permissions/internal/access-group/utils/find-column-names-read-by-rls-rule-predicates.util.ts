/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { getColumnNameToFieldMetadataIdMap } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-column-name-to-field-metadata-id.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export const findColumnNamesReadByRlsRulePredicates = ({
  predicates,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  predicates: Pick<
    RowLevelPermissionPredicate,
    'fieldMetadataId' | 'relationFieldMetadataId'
  >[];
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): string[] => {
  const predicateFieldMetadataIds = new Set(
    predicates
      .flatMap(({ fieldMetadataId, relationFieldMetadataId }) => [
        fieldMetadataId,
        relationFieldMetadataId,
      ])
      .filter(isDefined),
  );
  const predicateMorphIds = new Set(
    [...predicateFieldMetadataIds]
      .map(
        (fieldMetadataId) =>
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          })?.morphId,
      )
      .filter(isDefined),
  );

  return Object.entries(
    getColumnNameToFieldMetadataIdMap(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    ),
  )
    .filter(([, fieldMetadataId]) => {
      const morphId = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })?.morphId;

      return (
        predicateFieldMetadataIds.has(fieldMetadataId) ||
        (isDefined(morphId) && predicateMorphIds.has(morphId))
      );
    })
    .map(([columnName]) => columnName);
};
