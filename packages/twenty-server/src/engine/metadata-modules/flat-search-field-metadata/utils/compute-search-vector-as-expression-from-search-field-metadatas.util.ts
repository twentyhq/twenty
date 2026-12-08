import { type FieldMetadataType } from 'twenty-shared/types';
import { isSearchableFieldType } from 'twenty-shared/utils';

import {
  type FieldTypeAndNameMetadata,
  getTsVectorColumnExpressionFromFields,
} from 'src/engine/workspace-manager/utils/get-ts-vector-column-expression.util';

export type SearchVectorTargetField = {
  name: string;
  type: FieldMetadataType;
  // Per-object ordinal from the searchFieldMetadata row, driving deterministic order.
  position: number;
  // Tie-break for rows sharing a position (searchFieldMetadata universalIdentifier).
  sortKey: string;
  isLabelIdentifier: boolean;
};

export const buildSearchVectorTargetField = ({
  field,
  position,
  sortKey,
  isLabelIdentifier,
}: {
  field: { name: string; type: FieldMetadataType };
  position: number;
  sortKey: string;
  isLabelIdentifier: boolean;
}): SearchVectorTargetField => ({
  name: field.name,
  type: field.type,
  position,
  sortKey,
  isLabelIdentifier,
});

// Builds the searchVector to_tsvector asExpression from an object's targeted fields.
// Callers MUST pass the POST-change field set (account for rows added/removed in the
// same operation), not re-read stale maps. Ordering is deterministic only to minimize
// asExpression churn — tsvector matching is order-insensitive.
export const computeSearchVectorAsExpressionFromSearchFieldMetadatas = (
  targetSearchableFields: SearchVectorTargetField[],
): string => {
  const orderedSearchableFields: FieldTypeAndNameMetadata[] = [
    ...targetSearchableFields,
  ]
    .sort((a, b) => {
      if (a.position !== b.position) {
        return a.position - b.position;
      }

      return a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0;
    })
    .flatMap((targetField) =>
      isSearchableFieldType(targetField.type)
        ? [
            {
              name: targetField.name,
              type: targetField.type,
              isLabelIdentifier: targetField.isLabelIdentifier,
            },
          ]
        : [],
    );

  return getTsVectorColumnExpressionFromFields(orderedSearchableFields);
};
