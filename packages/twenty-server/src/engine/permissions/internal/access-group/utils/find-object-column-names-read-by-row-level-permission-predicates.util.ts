/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { getColumnNameToFieldMetadataIdMap } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-column-name-to-field-metadata-id.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export const findObjectColumnNamesReadByRowLevelPermissionPredicates = ({
  rowLevelPermissionPredicates,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  rowLevelPermissionPredicates: Pick<
    RowLevelPermissionPredicate,
    'fieldMetadataId' | 'relationFieldMetadataId'
  >[];
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): string[] => {
  const fieldMetadataIdsReadByPredicates = new Set(
    rowLevelPermissionPredicates
      .flatMap(({ fieldMetadataId, relationFieldMetadataId }) => [
        fieldMetadataId,
        relationFieldMetadataId,
      ])
      .filter(isDefined),
  );
  const morphIdsReadByPredicates = new Set(
    [...fieldMetadataIdsReadByPredicates]
      .map(
        (fieldMetadataId) =>
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          })?.morphId,
      )
      .filter(isDefined),
  );
  const fieldMetadataIdByObjectColumnName = getColumnNameToFieldMetadataIdMap(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  );

  return Object.entries(fieldMetadataIdByObjectColumnName)
    .filter(([, columnFieldMetadataId]) => {
      const columnMorphId = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: columnFieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })?.morphId;

      return (
        fieldMetadataIdsReadByPredicates.has(columnFieldMetadataId) ||
        (isDefined(columnMorphId) &&
          morphIdsReadByPredicates.has(columnMorphId))
      );
    })
    .map(([objectColumnName]) => objectColumnName);
};
