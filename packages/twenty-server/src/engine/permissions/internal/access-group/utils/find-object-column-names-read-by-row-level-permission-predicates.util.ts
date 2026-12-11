/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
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
  const flatFieldMetadatasReadByPredicates =
    findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: [...fieldMetadataIdsReadByPredicates],
      flatEntityMaps: flatFieldMetadataMaps,
    });
  const morphIdsReadByPredicates = new Set(
    flatFieldMetadatasReadByPredicates
      .map(({ morphId }) => morphId)
      .filter(isDefined),
  );
  const fieldMetadataIdByObjectColumnName = getColumnNameToFieldMetadataIdMap(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  );
  const objectColumnNames = Object.keys(fieldMetadataIdByObjectColumnName);

  return objectColumnNames.filter((objectColumnName) => {
    const columnFieldMetadataId =
      fieldMetadataIdByObjectColumnName[objectColumnName];
    const columnFlatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: columnFieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });
    const columnMorphId = columnFlatFieldMetadata?.morphId;
    const isColumnFieldMetadataReadByPredicates =
      fieldMetadataIdsReadByPredicates.has(columnFieldMetadataId);
    const isColumnOfMorphRelationReadByPredicates =
      isDefined(columnMorphId) && morphIdsReadByPredicates.has(columnMorphId);

    return (
      isColumnFieldMetadataReadByPredicates ||
      isColumnOfMorphRelationReadByPredicates
    );
  });
};
