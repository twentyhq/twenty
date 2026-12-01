import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getRelationIdFieldNames } from '@/object-metadata/utils/getRelationIdFieldNames';
import { getRecordFieldLookupTarget } from '@/object-record/record-column-lookup/utils/getRecordFieldLookupTarget';
import { isLookupTargetFieldReadable } from '@/object-record/record-column-lookup/utils/isLookupTargetFieldReadable';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { isCanonicalRecordField } from '@/object-record/record-field/utils/isCanonicalRecordField';
import { ViewType } from '@/views/types/ViewType';
import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from 'twenty-shared/constants';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  findById,
  isDefined,
  type RecordExportSelection,
} from 'twenty-shared/utils';

const SUB_FIELD_NAMES_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, Record<string, string>>
> = COMPOSITE_FIELD_SUB_FIELD_LABELS;

const toFieldSelection = (
  fieldMetadataItem: Pick<FieldMetadataItem, 'name' | 'type'>,
): RecordExportSelection => ({
  fieldName: fieldMetadataItem.name,
  selections: Object.keys(
    SUB_FIELD_NAMES_BY_FIELD_TYPE[fieldMetadataItem.type] ?? {},
  ).map((subFieldName) => ({ fieldName: subFieldName, selections: [] })),
});

const toScalarSelections = (fieldNames: string[]): RecordExportSelection[] =>
  fieldNames.map((fieldName) => ({ fieldName, selections: [] }));

// A relation column exports its join columns, as relations are re-imported by id
const toOwnColumnSelections = (
  fieldMetadataItem: FieldMetadataItem,
): RecordExportSelection[] => {
  if (fieldMetadataItem.type === FieldMetadataType.RELATION) {
    if (fieldMetadataItem.relation?.type !== RelationType.MANY_TO_ONE) {
      return [];
    }

    return toScalarSelections(getRelationIdFieldNames(fieldMetadataItem));
  }

  if (fieldMetadataItem.type === FieldMetadataType.MORPH_RELATION) {
    const manyToOneMorphRelations = (
      fieldMetadataItem.morphRelations ?? []
    ).filter(
      (morphRelation) => morphRelation.type === RelationType.MANY_TO_ONE,
    );

    return toScalarSelections(
      getRelationIdFieldNames({
        ...fieldMetadataItem,
        morphRelations: manyToOneMorphRelations,
      }),
    );
  }

  return [toFieldSelection(fieldMetadataItem)];
};

// Fields of the same relation are selected together, where its first column stands
const addSelection = (
  selections: RecordExportSelection[],
  selection: RecordExportSelection,
): RecordExportSelection[] => {
  const existingSelection = selections.find(
    ({ fieldName }) => fieldName === selection.fieldName,
  );

  if (!isDefined(existingSelection)) {
    return [...selections, selection];
  }

  return selections.map((currentSelection) =>
    currentSelection === existingSelection
      ? {
          ...currentSelection,
          selections: selection.selections.reduce(
            addSelection,
            currentSelection.selections,
          ),
        }
      : currentSelection,
  );
};

export const getRecordIndexExportSelections = ({
  recordFields,
  objectMetadataItem,
  objectMetadataItems,
  isLookupColumnsEnabled,
  viewType = ViewType.TABLE,
  groupByFieldMetadataItemId,
}: {
  recordFields: Pick<
    RecordField,
    | 'fieldMetadataItemId'
    | 'isCanonical'
    | 'relationTargetFieldMetadataId'
    | 'relationScope'
  >[];
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  isLookupColumnsEnabled: boolean;
  viewType?: ViewType;
  groupByFieldMetadataItemId?: string;
}): RecordExportSelection[] =>
  [
    ...recordFields,
    // A board groups by a field it may hide, which the export still needs
    ...(viewType === ViewType.KANBAN && isDefined(groupByFieldMetadataItemId)
      ? [{ fieldMetadataItemId: groupByFieldMetadataItemId }]
      : []),
  ]
    .flatMap((recordField): RecordExportSelection[] => {
      const fieldMetadataItem = objectMetadataItem.fields.find(
        findById(recordField.fieldMetadataItemId),
      );

      if (!isDefined(fieldMetadataItem)) {
        return [];
      }

      if (isCanonicalRecordField(recordField)) {
        return toOwnColumnSelections(fieldMetadataItem);
      }

      // Filtered related-record and summary columns cannot be exported yet
      if (isLookupColumnsEnabled && isDefined(recordField.relationScope)) {
        return [];
      }

      const lookupTarget = getRecordFieldLookupTarget({
        recordField,
        fieldMetadataItem,
        objectMetadataItems,
        isLookupColumnsEnabled,
      });

      // Without a lookup target the table renders the column as its plain field
      if (!isDefined(lookupTarget)) {
        return toOwnColumnSelections(fieldMetadataItem);
      }

      if (!isLookupTargetFieldReadable(lookupTarget)) {
        return [];
      }

      return [
        {
          fieldName: fieldMetadataItem.name,
          selections: [
            toFieldSelection(lookupTarget.lookupTargetFieldMetadataItem),
          ],
        },
      ];
    })
    .reduce(addSelection, [{ fieldName: 'id', selections: [] }]);
