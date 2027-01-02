import { FieldMetadataType } from '@/types/FieldMetadataType';
import { isDefined } from '@/utils';
import { isObject } from 'class-validator';

import { CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX } from '../../constants/CaptureAllVariableTagInnerRegex';
import { parseVariablePath } from '../../utils/variable-path.util';
import { type BaseOutputSchemaV2 } from '../types/BaseOutputSchema';
import {
  type FieldOutputSchemaV2,
  type FindRecordsOutputSchema,
  type FormOutputSchema,
  type IteratorOutputSchema,
  type ManualTriggerOutputSchema,
  type RecordFieldLeaf,
  type RecordFieldNodeValue,
  type RecordOutputSchemaV2,
  type VariableSearchResult,
} from '../types/OutputSchema';
import { isBaseOutputSchemaV2 } from '../guards/isBaseOutputSchemaV2';
import { isFlattenedArrayOutputSchema } from './flattened-array-output-schema';

const EMPTY_RESULT: VariableSearchResult = {
  variableLabel: undefined,
  variablePathLabel: undefined,
};

const isRecordOutputSchemaV2 = (
  schema: unknown,
): schema is RecordOutputSchemaV2 =>
  isObject(schema) &&
  '_outputSchemaType' in schema &&
  schema._outputSchemaType === 'RECORD';

const isBaseOutputSchemaV2Shape = (
  schema: unknown,
): schema is BaseOutputSchemaV2 =>
  isObject(schema) &&
  !Array.isArray(schema) &&
  !('_outputSchemaType' in schema);

const stripBrackets = (rawVariableName: string): string =>
  rawVariableName.replace(
    CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX,
    (_, variableName) => variableName,
  );

const getFieldFromSchema = (
  fieldKey: string,
  recordSchema: RecordFieldNodeValue,
): FieldOutputSchemaV2 | undefined =>
  isRecordOutputSchemaV2(recordSchema)
    ? recordSchema.fields[fieldKey]
    : (recordSchema as Record<string, RecordFieldLeaf>)[fieldKey];

const getCompositeSubFieldName = (
  recordSchema: RecordFieldNodeValue,
  fieldKey: string,
): string | undefined => {
  if (isRecordOutputSchemaV2(recordSchema)) {
    return undefined;
  }

  const field = (recordSchema as Record<string, RecordFieldLeaf>)[fieldKey];

  return field?.isCompositeSubField ? fieldKey : undefined;
};

const isIdFieldName = (fieldName: string): boolean =>
  fieldName === 'id' || fieldName.endsWith('.id');

const navigateToTargetField = (
  startingSchema: RecordOutputSchemaV2,
  pathSegments: string[],
): { schema: RecordFieldNodeValue; pathLabels: string[] } | null => {
  let currentSchema: RecordFieldNodeValue = startingSchema;
  const pathLabels: string[] = [];

  for (const pathSegment of pathSegments) {
    const field = getFieldFromSchema(pathSegment, currentSchema);

    if (!isDefined(field)) {
      return null;
    }

    if (isDefined(field.label)) {
      pathLabels.push(field.label);
    }

    const nextSchema = field.value;

    if (!isDefined(nextSchema)) {
      return null;
    }

    currentSchema = nextSchema as RecordFieldNodeValue;
  }

  return { schema: currentSchema, pathLabels };
};

const buildRecordVariableResult = (
  stepName: string,
  pathLabels: string[],
  targetSchema: RecordFieldNodeValue,
  targetFieldName: string,
  isFullRecord: boolean,
  stepNameLabel?: string,
): VariableSearchResult => {
  const targetField = getFieldFromSchema(targetFieldName, targetSchema);
  const targetRecordObject =
    isRecordOutputSchemaV2(targetSchema) && isIdFieldName(targetFieldName)
      ? targetSchema.object
      : undefined;
  const variableLabel =
    isFullRecord && isDefined(targetRecordObject)
      ? targetRecordObject.label
      : targetField?.label;

  if (!variableLabel) {
    return EMPTY_RESULT;
  }

  const fullPathSegments = [stepName, ...pathLabels, variableLabel];
  const basePath = fullPathSegments.join(' > ');
  const variablePathLabel = stepNameLabel
    ? `${basePath} (${stepNameLabel})`
    : basePath;

  return {
    variableLabel,
    variablePathLabel,
    variableType: targetField?.type,
    fieldMetadataId: targetField?.fieldMetadataId,
    compositeFieldSubFieldName: getCompositeSubFieldName(
      targetSchema,
      targetFieldName,
    ),
    objectMetadataId: targetRecordObject?.objectMetadataId,
  };
};

type SearchSchemaParams<TSchema> = {
  schema: TSchema;
  segments: string[];
  stepName: string;
  isFullRecord: boolean;
  stepNameLabel?: string;
};

const searchRecordOutputSchema = ({
  schema,
  segments,
  stepName,
  isFullRecord,
  stepNameLabel,
}: SearchSchemaParams<RecordOutputSchemaV2>): VariableSearchResult => {
  const selectedField = segments[segments.length - 1];

  if (!isDefined(selectedField)) {
    return EMPTY_RESULT;
  }

  const navigationResult = navigateToTargetField(schema, segments.slice(0, -1));

  if (!navigationResult) {
    return EMPTY_RESULT;
  }

  return buildRecordVariableResult(
    stepName,
    navigationResult.pathLabels,
    navigationResult.schema,
    selectedField,
    isFullRecord,
    stepNameLabel,
  );
};

const navigateBaseToTargetField = (
  startingSchema: BaseOutputSchemaV2,
  pathSegments: string[],
): { schema: BaseOutputSchemaV2; pathLabels: string[] } | null => {
  let currentSchema: BaseOutputSchemaV2 = startingSchema;
  const pathLabels: string[] = [];

  for (const pathSegment of pathSegments) {
    const field = currentSchema[pathSegment];

    if (!isDefined(field) || field.isLeaf === true) {
      return null;
    }

    if (!isDefined(field.value)) {
      return null;
    }

    pathLabels.push(field.label);
    currentSchema = field.value;
  }

  return { schema: currentSchema, pathLabels };
};

const searchBaseOutputSchema = ({
  schema,
  segments,
  stepName,
}: Pick<
  SearchSchemaParams<BaseOutputSchemaV2>,
  'schema' | 'segments' | 'stepName'
>): VariableSearchResult => {
  const selectedField = segments[segments.length - 1];

  if (!isDefined(selectedField)) {
    return EMPTY_RESULT;
  }

  const navigationResult = navigateBaseToTargetField(
    schema,
    segments.slice(0, -1),
  );

  if (!navigationResult) {
    return EMPTY_RESULT;
  }

  const targetField = navigationResult.schema[selectedField];

  if (!isDefined(targetField)) {
    return EMPTY_RESULT;
  }

  const fullPathSegments = [
    stepName,
    ...navigationResult.pathLabels,
    targetField.label,
  ];
  const variablePathLabel = fullPathSegments.join(' > ');

  return {
    variableLabel: targetField.label,
    variablePathLabel,
    variableType: targetField.type,
    objectMetadataId: targetField.isLeaf
      ? targetField.objectMetadataId
      : undefined,
  };
};

const searchRecordEventOutputSchema = ({
  segments,
  ...params
}: SearchSchemaParams<RecordOutputSchemaV2>): VariableSearchResult =>
  // Event schemas key their fields by a dotted prefix, e.g. "properties.after.name"
  searchRecordOutputSchema({
    ...params,
    segments: [segments.slice(0, 3).join('.'), ...segments.slice(3)],
  });

const searchFindRecordsOutputSchema = ({
  schema,
  segments: [searchResultKey, ...remainingSegments],
  stepName,
  isFullRecord,
  stepNameLabel,
}: SearchSchemaParams<FindRecordsOutputSchema>): VariableSearchResult => {
  const buildPathLabel = (label: string) =>
    stepNameLabel
      ? `${stepName} > ${label} (${stepNameLabel})`
      : `${stepName} > ${label}`;

  switch (searchResultKey) {
    case 'first':
      return isDefined(schema.first?.value)
        ? searchRecordOutputSchema({
            schema: schema.first.value,
            segments: remainingSegments,
            stepName: `${stepName} > ${schema.first.label ?? 'First'}`,
            isFullRecord,
            stepNameLabel,
          })
        : EMPTY_RESULT;
    case 'totalCount': {
      const label = schema.totalCount?.label ?? 'Total Count';

      return {
        variableLabel: label,
        variablePathLabel: buildPathLabel(label),
        variableType: FieldMetadataType.NUMBER,
      };
    }
    case 'all': {
      const label = schema.all?.label ?? 'All Records';

      return {
        variableLabel: label,
        variablePathLabel: buildPathLabel(label),
        variableType: FieldMetadataType.ARRAY,
        objectMetadataId: schema.all?.objectMetadataId,
      };
    }
    default:
      return EMPTY_RESULT;
  }
};

const searchFormOutputSchema = ({
  schema,
  segments: [fieldName, ...remainingSegments],
  stepName,
  isFullRecord,
}: SearchSchemaParams<FormOutputSchema>): VariableSearchResult => {
  if (!isDefined(fieldName)) {
    return EMPTY_RESULT;
  }

  const formField = schema[fieldName];

  if (!isDefined(formField)) {
    return EMPTY_RESULT;
  }

  if (formField.isLeaf) {
    return {
      variableLabel: formField.label,
      variablePathLabel: `${stepName} > ${formField.label}`,
      variableType: formField.type,
      fieldMetadataId:
        'fieldMetadataId' in formField ? formField.fieldMetadataId : undefined,
    };
  }

  return searchRecordOutputSchema({
    schema: formField.value,
    segments: remainingSegments,
    stepName: `${stepName} > ${formField.label}`,
    isFullRecord,
  });
};

const searchCodeOutputSchema = ({
  schema,
  segments,
  stepName,
}: Pick<
  SearchSchemaParams<unknown>,
  'schema' | 'segments' | 'stepName'
>): VariableSearchResult => {
  if (!isBaseOutputSchemaV2(schema)) {
    return EMPTY_RESULT;
  }

  if (segments.length === 0 && isFlattenedArrayOutputSchema(schema)) {
    return {
      variableLabel: stepName,
      variablePathLabel: stepName,
      variableType: FieldMetadataType.ARRAY,
    };
  }

  return searchBaseOutputSchema({ schema, segments, stepName });
};

const searchIteratorOutputSchema = ({
  schema: { currentItem },
  segments: [iteratorResultKey, ...remainingSegments],
  stepName,
  isFullRecord,
}: SearchSchemaParams<IteratorOutputSchema>): VariableSearchResult => {
  switch (iteratorResultKey) {
    case 'currentItemIndex':
      return {
        variableLabel: 'Current Item Index',
        variablePathLabel: `${stepName} > Current Item Index`,
        variableType: FieldMetadataType.NUMBER,
      };
    case 'hasProcessedAllItems':
      return {
        variableLabel: 'Has Processed All Items',
        variablePathLabel: `${stepName} > Has Processed All Items`,
        variableType: FieldMetadataType.BOOLEAN,
      };
    case 'currentItem': {
      const currentItemSchema = currentItem?.value;

      if (!isDefined(currentItemSchema)) {
        return EMPTY_RESULT;
      }

      if (remainingSegments.length > 0) {
        if (isRecordOutputSchemaV2(currentItemSchema)) {
          return searchRecordOutputSchema({
            schema: currentItemSchema,
            segments: remainingSegments,
            stepName: `${stepName} > Current Item`,
            isFullRecord,
          });
        }

        if (isBaseOutputSchemaV2Shape(currentItemSchema)) {
          return searchBaseOutputSchema({
            schema: currentItemSchema,
            segments: remainingSegments,
            stepName,
          });
        }
      }

      return {
        variableLabel: currentItem.label,
        variablePathLabel: `${stepName} > ${currentItem.label}`,
        variableType: currentItem.isLeaf ? currentItem.type : 'unknown',
      };
    }
    default:
      return EMPTY_RESULT;
  }
};

const searchManualTriggerOutputSchema = ({
  schema: { payload, metadata },
  segments: [nodeKey, ...remainingSegments],
  stepName,
  isFullRecord,
}: SearchSchemaParams<ManualTriggerOutputSchema>): VariableSearchResult => {
  if (nodeKey === 'metadata' && remainingSegments.length > 0) {
    return searchBaseOutputSchema({
      schema: metadata.value,
      segments: remainingSegments,
      stepName: `${stepName} > ${metadata.label}`,
    });
  }

  if (nodeKey !== 'payload' || !isDefined(payload)) {
    return EMPTY_RESULT;
  }

  const payloadStepName = `${stepName} > ${payload.label}`;

  // Single-record triggers nest a record schema, bulk triggers a plain map.
  return isRecordOutputSchemaV2(payload.value)
    ? searchRecordOutputSchema({
        schema: payload.value,
        segments: remainingSegments,
        stepName: payloadStepName,
        isFullRecord,
      })
    : searchBaseOutputSchema({
        schema: payload.value,
        segments: remainingSegments,
        stepName: payloadStepName,
      });
};

export const searchVariableInOutputSchema = ({
  schema,
  stepType,
  rawVariableName,
  ...params
}: {
  schema: unknown;
  stepType: string;
  stepName: string;
  rawVariableName: string;
  isFullRecord: boolean;
  stepNameLabel?: string;
}): VariableSearchResult => {
  const [stepId, ...segments] = parseVariablePath(
    stripBrackets(rawVariableName),
  );

  if (!isDefined(schema) || !isDefined(stepId)) {
    return EMPTY_RESULT;
  }

  switch (stepType) {
    case 'CREATE_RECORD':
    case 'UPDATE_RECORD':
    case 'DELETE_RECORD':
    case 'UPSERT_RECORD':
    case 'PICK_RECORD':
      return searchRecordOutputSchema({
        schema: schema as RecordOutputSchemaV2,
        segments,
        stepName: params.stepName,
        isFullRecord: params.isFullRecord,
      });
    case 'DATABASE_EVENT':
      return searchRecordEventOutputSchema({
        schema: schema as RecordOutputSchemaV2,
        segments,
        stepName: params.stepName,
        isFullRecord: params.isFullRecord,
      });
    case 'MANUAL':
      return searchManualTriggerOutputSchema({
        schema: schema as ManualTriggerOutputSchema,
        segments,
        ...params,
      });
    case 'FIND_RECORDS':
      return searchFindRecordsOutputSchema({
        schema: schema as FindRecordsOutputSchema,
        segments,
        ...params,
      });
    case 'FORM':
      return searchFormOutputSchema({
        schema: schema as FormOutputSchema,
        segments,
        ...params,
      });
    case 'CODE':
      return searchCodeOutputSchema({ schema, segments, ...params });
    case 'ITERATOR':
      return searchIteratorOutputSchema({
        schema: schema as IteratorOutputSchema,
        segments,
        ...params,
      });
    default:
      return searchBaseOutputSchema({
        schema: schema as BaseOutputSchemaV2,
        segments,
        ...params,
      });
  }
};
