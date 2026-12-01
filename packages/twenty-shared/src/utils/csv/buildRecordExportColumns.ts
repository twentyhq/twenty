import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from '@/constants/CompositeFieldSubFieldLabels';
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

export const buildRecordExportColumns = (
  fields: {
    name: string;
    label: string;
    type: FieldMetadataType;
    relationType?: RelationType;
    subFieldLabels?: Record<string, string>;
    // Narrows a composite field to these sub-fields, in this order
    subFieldNames?: string[];
    relationFieldName?: string;
  }[],
): RecordExportColumn[] => [
  {
    fieldName: 'id',
    label: doNotTranslate('Id'),
    type: FieldMetadataType.UUID,
  },
  ...fields
    .filter(
      (field) => isDefined(field.relationFieldName) || field.name !== 'id',
    )
    .flatMap((field): RecordExportColumn[] => {
      const relationPath = isDefined(field.relationFieldName)
        ? { relationFieldName: field.relationFieldName }
        : {};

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
            ...relationPath,
          },
        ];
      }

      const subFieldEntries = isDefined(field.subFieldNames)
        ? field.subFieldNames.flatMap((subFieldName) =>
            isDefined(subFields[subFieldName])
              ? [[subFieldName, subFields[subFieldName]] as const]
              : [],
          )
        : Object.entries(subFields);

      return subFieldEntries.map(([subFieldName, label]) => ({
        fieldName: field.name,
        label: `${field.label} / ${field.subFieldLabels?.[subFieldName] ?? label}`,
        type: field.type,
        subFieldName,
        ...relationPath,
      }));
    }),
];
