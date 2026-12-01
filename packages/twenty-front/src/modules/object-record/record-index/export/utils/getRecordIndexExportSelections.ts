import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRecordFieldLookupTarget } from '@/object-record/record-column-lookup/utils/getRecordFieldLookupTarget';
import { isLookupTargetFieldReadable } from '@/object-record/record-column-lookup/utils/isLookupTargetFieldReadable';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { isCanonicalRecordField } from '@/object-record/record-field/utils/isCanonicalRecordField';
import { ViewType } from '@/views/types/ViewType';
import {
  findById,
  getRecordExportFieldSelections,
  isDefined,
  type RecordExportSelection,
} from 'twenty-shared/utils';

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
        return getRecordExportFieldSelections(fieldMetadataItem);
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
        return getRecordExportFieldSelections(fieldMetadataItem);
      }

      if (!isLookupTargetFieldReadable(lookupTarget)) {
        return [];
      }

      return [
        {
          fieldName: fieldMetadataItem.name,
          selections: getRecordExportFieldSelections(
            lookupTarget.lookupTargetFieldMetadataItem,
          ),
        },
      ];
    })
    .reduce(addSelection, [{ fieldName: 'id', selections: [] }]);
