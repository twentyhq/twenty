import { type OutputSchemaV2 } from '@/workflow/workflow-variables/types/StepOutputSchemaV2';
import { isRecordOutputSchemaV2 } from '@/workflow/workflow-variables/types/guards/isRecordOutputSchemaV2';
import { isFieldTypeCompatibleWithRecordId } from '@/workflow/workflow-variables/utils/isFieldTypeCompatibleWithRecordId';
import { isObject } from '@sniptt/guards';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';
import {
  type BaseOutputSchemaV2,
  type FieldOutputSchemaV2,
  type InputSchemaPropertyType,
  type Leaf,
  type Node,
} from 'twenty-shared/workflow';

type SchemaField = FieldOutputSchemaV2 | Leaf | Node;

type FilterField = (field: SchemaField) => SchemaField | undefined;

const filterFields = <TFields extends object>(
  fields: TFields,
  filterField: FilterField,
): TFields =>
  Object.fromEntries(
    Object.entries(fields)
      .map(([key, field]) => [key, filterField(field)])
      .filter(([, field]) => isDefined(field)),
  );

const keepSelectableRecords = (
  outputSchema: OutputSchemaV2,
  recordListObjectMetadataIds: string[],
): OutputSchemaV2 | undefined => {
  const filterField: FilterField = (field) => {
    if (!isObject(field)) {
      return undefined;
    }

    if (field.isLeaf) {
      const isSelectable =
        isFieldTypeCompatibleWithRecordId(field.type) ||
        ('objectMetadataId' in field &&
          isDefined(field.objectMetadataId) &&
          recordListObjectMetadataIds.includes(field.objectMetadataId));

      return isSelectable ? field : undefined;
    }

    const value = isDefined(field.value)
      ? keepSelectableRecords(field.value, recordListObjectMetadataIds)
      : undefined;

    return isDefined(value) ? ({ ...field, value } as SchemaField) : undefined;
  };

  if (isRecordOutputSchemaV2(outputSchema)) {
    const fields = filterFields(outputSchema.fields, filterField);

    return isDefined(outputSchema.object) || !isEmptyObject(fields)
      ? { ...outputSchema, fields }
      : undefined;
  }

  const filteredSchema = filterFields(
    outputSchema as BaseOutputSchemaV2,
    filterField,
  );

  return isEmptyObject(filteredSchema) ? undefined : filteredSchema;
};

const excludeFieldTypes = <TOutputSchema extends OutputSchemaV2>(
  outputSchema: TOutputSchema,
  fieldTypesToExclude: InputSchemaPropertyType[],
): TOutputSchema => {
  const filterField: FilterField = (field) => {
    // Some schemas, like the iterator's, also hold plain values.
    if (!isObject(field)) {
      return field;
    }

    if (fieldTypesToExclude.includes(field.type)) {
      return undefined;
    }

    return field.isLeaf === false && isObject(field.value)
      ? ({
          ...field,
          value: excludeFieldTypes(field.value, fieldTypesToExclude),
        } as SchemaField)
      : field;
  };

  return isRecordOutputSchemaV2(outputSchema)
    ? {
        ...outputSchema,
        fields: filterFields(outputSchema.fields, filterField),
      }
    : filterFields(outputSchema, filterField);
};

export const filterOutputSchema = ({
  shouldDisplayRecordFields,
  shouldDisplayRecordObjects,
  outputSchema,
  fieldTypesToExclude,
  recordListObjectMetadataIds = [],
}: {
  shouldDisplayRecordFields: boolean;
  shouldDisplayRecordObjects: boolean;
  outputSchema?: OutputSchemaV2;
  fieldTypesToExclude?: InputSchemaPropertyType[];
  recordListObjectMetadataIds?: string[];
}): OutputSchemaV2 | undefined => {
  if (!isDefined(outputSchema)) {
    return undefined;
  }

  const filteredOutputSchema = isDefined(fieldTypesToExclude)
    ? excludeFieldTypes(outputSchema, fieldTypesToExclude)
    : outputSchema;

  return shouldDisplayRecordObjects && !shouldDisplayRecordFields
    ? keepSelectableRecords(filteredOutputSchema, recordListObjectMetadataIds)
    : filteredOutputSchema;
};
