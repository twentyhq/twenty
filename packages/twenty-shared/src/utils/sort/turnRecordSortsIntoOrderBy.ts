import {
  FieldMetadataType,
  type OrderBy,
  type RecordGqlOperationOrderBy,
  ViewSortDirection,
} from '@/types';
import {
  getOrderByForFieldMetadataType,
  type OrderByFieldMetadata,
} from '@/utils/sort/getOrderByForFieldMetadataType';
import { getOrderByForRelationField } from '@/utils/sort/getOrderByForRelationField';
import { isDefined } from '@/utils/validation/isDefined';

type SortableField = OrderByFieldMetadata & { id: string };

// The order a record list shows, shared so an export orders rows like the table
export const turnRecordSortsIntoOrderBy = <TField extends SortableField>({
  recordSorts,
  findFieldById,
  findRelationLabelIdentifierField,
  shouldOrderByPosition,
}: {
  recordSorts: {
    fieldMetadataId: string;
    direction: `${ViewSortDirection}`;
    subFieldName?: string | null;
    relationTargetFieldMetadataId?: string | null;
  }[];
  findFieldById: (fieldMetadataId: string) => TField | undefined;
  findRelationLabelIdentifierField: (
    relationField: TField,
  ) => OrderByFieldMetadata | undefined;
  shouldOrderByPosition: boolean;
}): RecordGqlOperationOrderBy => [
  ...recordSorts.flatMap((recordSort): RecordGqlOperationOrderBy => {
    const field = findFieldById(recordSort.fieldMetadataId);

    if (!isDefined(field)) {
      return [];
    }

    // Nulls last in both directions so a sparse column doesn't open with a wall of empty rows
    const direction: OrderBy =
      recordSort.direction === ViewSortDirection.ASC
        ? 'AscNullsLast'
        : 'DescNullsLast';

    if (field.type !== FieldMetadataType.RELATION) {
      return getOrderByForFieldMetadataType({
        field,
        orderByDirection: direction,
        primaryCompositeSubField: recordSort.subFieldName,
      });
    }

    const relationTargetField = isDefined(
      recordSort.relationTargetFieldMetadataId,
    )
      ? findFieldById(recordSort.relationTargetFieldMetadataId)
      : undefined;

    if (isDefined(relationTargetField)) {
      return getOrderByForFieldMetadataType({
        field: relationTargetField,
        orderByDirection: direction,
        primaryCompositeSubField: recordSort.subFieldName,
      }).map((orderByEntry) => ({ [field.name]: orderByEntry }));
    }

    return getOrderByForRelationField({
      field,
      labelIdentifierField: findRelationLabelIdentifierField(field),
      orderByDirection: direction,
    });
  }),
  ...(shouldOrderByPosition ? [{ position: 'AscNullsFirst' as const }] : []),
];
