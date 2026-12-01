import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from '@/constants/CompositeFieldSubFieldLabels';
import { type AggregateOperations } from '@/types/AggregateOperations';
import { doNotTranslate } from '@/i18n/do-not-translate';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RecordExportColumn } from '@/types/RecordExportColumn';
import { RelationType } from '@/types/RelationType';
import { computeRecordExportJoinColumnLabel } from '@/utils/csv/computeRecordExportJoinColumnLabel';
import { computeRelationGqlFieldJoinColumnName } from '@/utils/fieldMetadata/compute-relation-gql-field-join-column-name';
import { isDefined } from '@/utils/validation/isDefined';

const FIELD_SUB_FIELD_LABELS: Partial<
  Record<FieldMetadataType, Record<string, string>>
> = COMPOSITE_FIELD_SUB_FIELD_LABELS;

const findSubFieldEntries = ({
  subFields,
  subFieldNames,
}: {
  subFields: Record<string, string>;
  subFieldNames?: string[];
}): [string, string][] => {
  if (!isDefined(subFieldNames)) {
    return Object.entries(subFields);
  }

  const subFieldLabelByName = new Map(Object.entries(subFields));

  return [...new Set(subFieldNames)].flatMap((subFieldName) => {
    const subFieldLabel = subFieldLabelByName.get(subFieldName);

    return isDefined(subFieldLabel) ? [[subFieldName, subFieldLabel]] : [];
  });
};

export const buildRecordExportColumns = (
  fields: {
    name: string;
    label: string;
    type: FieldMetadataType;
    relationType?: RelationType;
    subFieldLabels?: Record<string, string>;
    // Narrows a composite field to these sub-fields, in this order
    subFieldNames?: string[];
    selectedKeys?: string[];
    subFieldSelectedKeys?: Record<string, string[]>;
    relationFieldName?: string;
    relatedRecordList?: RecordExportColumn['relatedRecordList'];
    aggregateOperation?: `${AggregateOperations}`;
  }[],
): RecordExportColumn[] => [
  {
    fieldName: 'id',
    label: doNotTranslate('Id'),
    type: FieldMetadataType.UUID,
  },
  ...fields
    .filter(
      (field) =>
        isDefined(field.relationFieldName) ||
        isDefined(field.relatedRecordList) ||
        field.name !== 'id',
    )
    .flatMap((field): RecordExportColumn[] => {
      const relationPath = {
        ...(isDefined(field.relationFieldName) && {
          relationFieldName: field.relationFieldName,
        }),
        ...(isDefined(field.relatedRecordList) && {
          relatedRecordList: field.relatedRecordList,
        }),
      };

      if (isDefined(field.aggregateOperation)) {
        return [
          {
            fieldName: field.name,
            label: field.label,
            type: field.type,
            aggregateOperation: field.aggregateOperation,
          },
        ];
      }

      if (
        field.type === FieldMetadataType.RELATION ||
        field.type === FieldMetadataType.MORPH_RELATION
      ) {
        if (field.relationType !== RelationType.MANY_TO_ONE) {
          return [];
        }

        return [
          {
            fieldName: computeRelationGqlFieldJoinColumnName(field),
            label: computeRecordExportJoinColumnLabel({
              relationFieldLabel: field.label,
            }),
            type: FieldMetadataType.UUID,
            ...relationPath,
          },
        ];
      }

      const subFields = FIELD_SUB_FIELD_LABELS[field.type];

      if (!isDefined(subFields)) {
        return [
          {
            fieldName: field.name,
            label: field.label,
            type: field.type,
            ...(isDefined(field.selectedKeys) && {
              selectedKeys: field.selectedKeys,
            }),
            ...relationPath,
          },
        ];
      }

      return findSubFieldEntries({
        subFields,
        subFieldNames: field.subFieldNames,
      }).map(([subFieldName, label]) => ({
        fieldName: field.name,
        label: `${field.label} / ${field.subFieldLabels?.[subFieldName] ?? label}`,
        type: field.type,
        subFieldName,
        ...(isDefined(field.subFieldSelectedKeys?.[subFieldName]) && {
          selectedKeys: field.subFieldSelectedKeys[subFieldName],
        }),
        ...relationPath,
      }));
    }),
];
