import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type WorkspaceColumnShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

// Leave room under PostgreSQL's 65,535 bind limit for permission predicates.
const MAX_BATCH_VALUE_PARAMETERS = 32_000;

const NULLNESS_PREDICATE = /^"([^"]+)" IS (?:NOT )?NULL$/;

// Undefined for any other predicate: its index membership cannot be reasoned about here.
const getNullnessPredicateColumns = (
  indexWhereClause: string,
): string[] | undefined => {
  const columns = indexWhereClause
    .split(' AND ')
    .map((predicate) => NULLNESS_PREDICATE.exec(predicate)?.[1]);

  return columns.every(isDefined) ? columns : undefined;
};

export const canUpdateRecordsInOneStatement = ({
  records,
  distinctUpdatedColumns,
  columnShapeByColumnName,
  indexMetadataIds,
  flatIndexMaps,
}: {
  records: { id: string }[];
  distinctUpdatedColumns: string[][];
  columnShapeByColumnName: Record<
    string,
    Pick<WorkspaceColumnShape, 'fieldMetadataId'>
  >;
  indexMetadataIds: string[];
  flatIndexMaps: FlatEntityMaps<FlatIndexMetadata>;
}): boolean => {
  const [updatedColumns] = distinctUpdatedColumns;

  if (
    records.length < 2 ||
    distinctUpdatedColumns.length !== 1 ||
    updatedColumns.length === 0 ||
    records.length * (updatedColumns.length + 1) > MAX_BATCH_VALUE_PARAMETERS ||
    new Set(records.map(({ id }) => id)).size !== records.length
  ) {
    return false;
  }

  const updatedFieldIds = new Set<string>();

  for (const column of updatedColumns) {
    const shape = columnShapeByColumnName[column];

    if (!isDefined(shape)) {
      return false;
    }

    updatedFieldIds.add(shape.fieldMetadataId);
  }

  if (isDefined(columnShapeByColumnName.updatedAt)) {
    updatedFieldIds.add(columnShapeByColumnName.updatedAt.fieldMetadataId);
  }

  // Unique values can move between rows in input order. UPDATE can visit them in any order.
  return indexMetadataIds.every((indexMetadataId) => {
    const index = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: indexMetadataId,
      flatEntityMaps: flatIndexMaps,
    });

    if (!isDefined(index)) {
      return false;
    }

    if (!index.isUnique) {
      return true;
    }

    const predicateColumns = isDefined(index.indexWhereClause)
      ? getNullnessPredicateColumns(index.indexWhereClause)
      : [];

    return (
      isDefined(predicateColumns) &&
      predicateColumns.every((column) => {
        const shape = columnShapeByColumnName[column];

        return isDefined(shape) && !updatedFieldIds.has(shape.fieldMetadataId);
      }) &&
      index.flatIndexFieldMetadatas.length > 0 &&
      index.flatIndexFieldMetadatas.every(
        ({ fieldMetadataId }) => !updatedFieldIds.has(fieldMetadataId),
      )
    );
  });
};
