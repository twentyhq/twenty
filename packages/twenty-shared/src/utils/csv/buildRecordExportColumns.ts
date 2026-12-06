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

export const getRecordExportSubFieldLabels = (type: FieldMetadataType) =>
  FIELD_SUB_FIELD_LABELS[type];

// A composite field gets one column per sub-field; any other field is one cell
export const buildRecordExportFieldColumns = ({
  name,
  label,
  type,
  subFieldLabels,
  subFieldNames,
}: {
  name: string;
  label: string;
  type: FieldMetadataType;
  subFieldLabels?: Record<string, string>;
  subFieldNames?: string[];
}): RecordExportColumn[] => {
  const defaultSubFieldLabels = getRecordExportSubFieldLabels(type);

  if (!isDefined(defaultSubFieldLabels)) {
    return [{ fieldName: name, label, type }];
  }

  return (subFieldNames ?? Object.keys(defaultSubFieldLabels)).map(
    (subFieldName) => ({
      fieldName: name,
      label: `${label} / ${subFieldLabels?.[subFieldName] ?? defaultSubFieldLabels[subFieldName]}`,
      type,
      subFieldName,
    }),
  );
};

export const RECORD_EXPORT_ID_COLUMN: RecordExportColumn = {
  fieldName: 'id',
  label: doNotTranslate('Id'),
  type: FieldMetadataType.UUID,
};

export const buildRecordExportColumns = (
  fields: {
    name: string;
    label: string;
    type: FieldMetadataType;
    relationType?: RelationType;
    subFieldLabels?: Record<string, string>;
  }[],
): RecordExportColumn[] => [
  RECORD_EXPORT_ID_COLUMN,
  ...fields
    .filter((field) => field.name !== 'id')
    .flatMap((field): RecordExportColumn[] => {
      if (
        field.type !== FieldMetadataType.RELATION &&
        field.type !== FieldMetadataType.MORPH_RELATION
      ) {
        return buildRecordExportFieldColumns(field);
      }

      return field.relationType === RelationType.MANY_TO_ONE
        ? [
            {
              fieldName: computeRelationGqlFieldJoinColumnName(field),
              label: computeRecordExportJoinColumnLabel({
                relationFieldLabel: field.label,
              }),
              type: FieldMetadataType.UUID,
            },
          ]
        : [];
    }),
];
