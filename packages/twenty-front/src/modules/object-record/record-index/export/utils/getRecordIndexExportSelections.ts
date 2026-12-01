import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { type ObjectPermissionsByObjectMetadataId } from '@/object-metadata/types/ObjectPermissionsByObjectMetadataId';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { getRelationIdFieldNames } from '@/object-metadata/utils/getRelationIdFieldNames';
import { getRecordFieldLookupTarget } from '@/object-record/record-column-lookup/utils/getRecordFieldLookupTarget';
import { isLookupTargetFieldReadable } from '@/object-record/record-column-lookup/utils/isLookupTargetFieldReadable';
import { type ScopedRelationAlias } from '@/object-record/record-column-scope/types/ScopedRelationAlias';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { isCanonicalRecordField } from '@/object-record/record-field/utils/isCanonicalRecordField';
import { getRelationWithArgumentsFromRecordExportSelection } from '@/object-record/record-index/export/utils/getRelationWithArgumentsFromRecordExportSelection';
import { ViewType } from '@/views/types/ViewType';
import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from 'twenty-shared/constants';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  computeRelationWithArgumentsResponseKey,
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

type ExportedScopedRelationAlias = Pick<
  ScopedRelationAlias,
  | 'recordFieldId'
  | 'relationWithArguments'
  | 'relationObjectMetadataItem'
  | 'lookupTarget'
  | 'summary'
  | 'scopedRelationJunction'
  | 'isRestricted'
  | 'reachedObjectMetadataItemIds'
>;

const toScopedRelationSelections = ({
  relationWithArguments: { relationFieldName, filter, orderBy, first },
  relationObjectMetadataItem,
  lookupTarget,
  summary,
}: ExportedScopedRelationAlias): RecordExportSelection[] => {
  const listedFieldMetadataItem =
    lookupTarget?.lookupTargetFieldMetadataItem ??
    getLabelIdentifierFieldMetadataItem(relationObjectMetadataItem);

  if (!isDefined(summary) && !isDefined(listedFieldMetadataItem)) {
    return [];
  }

  const selection: RecordExportSelection = {
    fieldName: relationFieldName,
    arguments: {
      relationObjectNameSingular: relationObjectMetadataItem.nameSingular,
      filter,
      orderBy,
      first,
    },
    selections: isDefined(summary)
      ? [{ fieldName: summary.aggregateGqlFieldName, selections: [] }]
      : [
          {
            fieldName: 'edges',
            selections: [
              {
                fieldName: 'node',
                selections: isDefined(listedFieldMetadataItem)
                  ? [toFieldSelection(listedFieldMetadataItem)]
                  : [],
              },
            ],
          },
        ],
  };

  return [
    {
      ...selection,
      responseKey: computeRelationWithArgumentsResponseKey(
        getRelationWithArgumentsFromRecordExportSelection(selection),
      ),
    },
  ];
};

const getSelectionKey = ({ fieldName, responseKey }: RecordExportSelection) =>
  responseKey ?? fieldName;

// Fields of the same relation are selected together, where its first column stands
const addSelection = (
  selections: RecordExportSelection[],
  selection: RecordExportSelection,
): RecordExportSelection[] => {
  const existingSelection = selections.find(
    (currentSelection) =>
      getSelectionKey(currentSelection) === getSelectionKey(selection),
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
  scopedRelationAliases,
  objectPermissionsByObjectMetadataId,
  viewType = ViewType.TABLE,
  groupByFieldMetadataItemId,
}: {
  recordFields: (Pick<RecordField, 'fieldMetadataItemId'> &
    Partial<
      Pick<
        RecordField,
        'id' | 'isCanonical' | 'relationTargetFieldMetadataId' | 'relationScope'
      >
    >)[];
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  isLookupColumnsEnabled: boolean;
  scopedRelationAliases: ExportedScopedRelationAlias[];
  objectPermissionsByObjectMetadataId: ObjectPermissionsByObjectMetadataId;
  viewType?: ViewType;
  groupByFieldMetadataItemId?: string;
}): RecordExportSelection[] => {
  // The browser leaves out relations to records the user cannot read, so the export query must too
  const isObjectReadable = (objectMetadataItemId: string) =>
    canAccessThroughAllRecordsOrRlsPermission({
      objectRecordsPermissions: getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        objectMetadataItemId,
      ),
      operationType: 'read',
    });

  return [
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

      const scopedRelationAlias = scopedRelationAliases.find(
        ({ recordFieldId }) => recordFieldId === recordField.id,
      );

      if (isDefined(scopedRelationAlias)) {
        if (
          scopedRelationAlias.isRestricted ||
          !scopedRelationAlias.reachedObjectMetadataItemIds.every(
            isObjectReadable,
          )
        ) {
          return [];
        }

        // Lists through a join object reach their records through a further relation, which an export cannot list yet
        if (
          isDefined(scopedRelationAlias.scopedRelationJunction) &&
          !isDefined(scopedRelationAlias.summary)
        ) {
          return [];
        }

        return toScopedRelationSelections(scopedRelationAlias);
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

      if (
        !isLookupTargetFieldReadable(lookupTarget) ||
        !isObjectReadable(lookupTarget.relationObjectMetadataItem.id)
      ) {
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
};
