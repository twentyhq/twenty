/* @license Enterprise */

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { getColumnNameToFieldMetadataIdMap } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-column-name-to-field-metadata-id.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

// The ORM bumps updatedAt without listing it, and deletedAt always changes access.
export const isRecordUpdateWritingFieldMetadata = ({
  updatedColumnNames,
  fieldMetadataIds,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  updatedColumnNames: string[];
  fieldMetadataIds: Set<string>;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): boolean => {
  const fieldMetadataIdByColumnName = getColumnNameToFieldMetadataIdMap(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  );

  return [...updatedColumnNames, 'updatedAt'].some(
    (columnName) =>
      columnName === 'deletedAt' ||
      fieldMetadataIds.has(fieldMetadataIdByColumnName[columnName]),
  );
};
