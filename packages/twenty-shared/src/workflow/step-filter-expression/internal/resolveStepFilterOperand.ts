import { CONDITIONAL_EVALUATION_IDENTIFIER_PATTERN } from '@/conditional-evaluation/validate/constants/ConditionalEvaluationIdentifierPattern';
import { EXPRESSION_EVENT_VARIABLE_NAME } from '@/constants/ExpressionEventVariableName';
import { FORBIDDEN_PROPERTY_NAMES } from '@/constants/ForbiddenPropertyNames';
import { VALIDATION_RULE_ACTIONS_READING_BEFORE_SNAPSHOT } from '@/constants/ValidationRuleActionsReadingBeforeSnapshot';
import { VALIDATION_RULE_ACTIONS_WITH_PREVIOUS_RECORD } from '@/constants/ValidationRuleActionsWithPreviousRecord';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { compositeTypeDefinitions } from '@/types/composite-types/composite-type-definitions';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { type StepFilterConversionEvent } from '@/workflow/types/StepFilterConversionEvent';
import { type StepFilterConversionMode } from '@/workflow/types/StepFilterConversionMode';
import { computeRelationGqlFieldJoinColumnName } from '@/utils/fieldMetadata/compute-relation-gql-field-join-column-name';
import { CustomError } from '@/utils/errors/CustomError';
import { isExpressionReservedName } from '@/utils/expression/isExpressionReservedName';
import { parseStepFilterVariablePath } from '@/workflow/step-filter-expression/internal/parseStepFilterVariablePath';
import {
  toFunctionCallNode,
  toLiteralNode,
} from '@/workflow/step-filter-expression/internal/stepFilterExpressionNodes';
import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';
import { throwStepFilterConversionError } from '@/workflow/step-filter-expression/internal/throwStepFilterConversionError';
import { isDefined } from '@/utils/validation/isDefined';
import { TRIGGER_STEP_ID } from '@/workflow/constants/TriggerStepId';

type RecordSnapshotName = 'before' | 'after';

type RecordSnapshotRead = 'CURRENT' | 'PREVIOUS' | 'RAW';

const RELATION_TARGET_ID_FIELD_NAME = 'id';

const getRecordSnapshotRead = ({
  event,
  snapshotName,
}: {
  event: StepFilterConversionEvent & { kind: 'RECORD_EVENT' };
  snapshotName: RecordSnapshotName;
}): RecordSnapshotRead => {
  const isRecordBefore =
    VALIDATION_RULE_ACTIONS_READING_BEFORE_SNAPSHOT.includes(event.action);

  if (snapshotName === (isRecordBefore ? 'before' : 'after')) {
    return 'CURRENT';
  }

  return snapshotName === 'before' &&
    VALIDATION_RULE_ACTIONS_WITH_PREVIOUS_RECORD.includes(event.action)
    ? 'PREVIOUS'
    : 'RAW';
};

const toEventVariableOperand = (segments: string[]): StepFilterOperand => {
  const forbiddenSegment = segments.find((segment) =>
    FORBIDDEN_PROPERTY_NAMES.has(segment),
  );

  if (isDefined(forbiddenSegment)) {
    return throwStepFilterConversionError(
      'UNSUPPORTED_VARIABLE',
      `"${forbiddenSegment}" cannot be read in a condition`,
    );
  }

  const isWritableAsPath = segments.every(
    (segment) =>
      CONDITIONAL_EVALUATION_IDENTIFIER_PATTERN.test(segment) &&
      !isExpressionReservedName({ name: segment, isMember: true }),
  );
  const eventNode: ExpressionNode = {
    type: 'VARIABLE',
    path: EXPRESSION_EVENT_VARIABLE_NAME,
  };

  return {
    node: isWritableAsPath
      ? { ...eventNode, path: [eventNode.path, ...segments].join('.') }
      : toFunctionCallNode(
          'readPath',
          eventNode,
          ...segments.map(toLiteralNode),
        ),
  };
};

const getSubFieldType = ({
  field,
  subFieldName,
  path,
}: {
  field: ExpressionFieldDescriptor;
  subFieldName: string | undefined;
  path: string;
}): FieldMetadataType | undefined => {
  if (!isDefined(subFieldName)) {
    return field.type;
  }

  const subField = compositeTypeDefinitions
    .get(field.type)
    ?.properties.find((property) => property.name === subFieldName);

  return isDefined(subField)
    ? subField.type
    : throwStepFilterConversionError(
        'UNSUPPORTED_FIELD_PATH',
        `"${path}" reads inside the value of a field`,
      );
};

const isManyToOneRelation = (field: ExpressionFieldDescriptor) =>
  field.type === FieldMetadataType.RELATION &&
  field.relationType === RelationType.MANY_TO_ONE;

type RecordFieldRead = {
  snapshotName: RecordSnapshotName;
  snapshotRead: RecordSnapshotRead;
  fieldPath: string[];
  fields: ExpressionFieldDescriptor[];
};

const resolveKnownRecordFieldOperand = ({
  snapshotName,
  snapshotRead,
  fieldPath,
  fields,
}: RecordFieldRead): StepFilterOperand => {
  const path = fieldPath.join('.');
  const snapshotSegments = ['properties', snapshotName];
  const rawRecordPath = [
    EXPRESSION_EVENT_VARIABLE_NAME,
    ...snapshotSegments,
  ].join('.');
  const [fieldName, secondSegment, thirdSegment] = fieldPath;
  const joinColumnRelation = fields.find(
    (field) =>
      isManyToOneRelation(field) &&
      fieldPath.length === 1 &&
      computeRelationGqlFieldJoinColumnName({ name: field.name }) === fieldName,
  );
  const field =
    fields.find(({ name }) => name === fieldName) ?? joinColumnRelation;

  if (!isDefined(field) || !isDefined(fieldName)) {
    return throwStepFilterConversionError(
      'UNKNOWN_FIELD',
      `"${path}" is not a field of the object`,
    );
  }

  const toFieldNode = (
    fieldNode: Omit<ExpressionFieldNode, 'type'>,
  ): ExpressionFieldNode => ({
    type: 'FIELD',
    ...fieldNode,
    ...(snapshotRead === 'PREVIOUS' && { isPreviousValue: true }),
  });

  if (!isManyToOneRelation(field)) {
    const subFieldName = secondSegment;

    if (
      field.type === FieldMetadataType.RELATION ||
      field.type === FieldMetadataType.MORPH_RELATION ||
      fieldPath.length > 2
    ) {
      return throwStepFilterConversionError(
        'UNSUPPORTED_FIELD_PATH',
        `"${path}" cannot be read in a condition`,
      );
    }

    const fieldReference = {
      fieldUniversalIdentifier: field.universalIdentifier,
      ...(isDefined(subFieldName) && { subFieldName }),
    };
    const rawFieldNode: ExpressionFieldNode = {
      type: 'FIELD',
      record: rawRecordPath,
      ...fieldReference,
    };
    const fieldType = getSubFieldType({ field, subFieldName, path });

    return snapshotRead === 'RAW'
      ? { node: rawFieldNode }
      : {
          node: toFieldNode(fieldReference),
          fieldType,
          ...(fieldType === FieldMetadataType.BOOLEAN && {
            definednessNode: rawFieldNode,
          }),
        };
  }

  const relationIdField = field.relationTargetFields?.find(
    ({ name }) => name === RELATION_TARGET_ID_FIELD_NAME,
  );
  const isRelationIdPath =
    fieldPath.length === 1 ||
    (fieldPath.length === 2 && secondSegment === RELATION_TARGET_ID_FIELD_NAME);

  if (snapshotRead === 'RAW') {
    // An event carries a relation as its join column, and no related record
    return toEventVariableOperand([
      ...snapshotSegments,
      ...(isRelationIdPath
        ? [computeRelationGqlFieldJoinColumnName({ name: field.name })]
        : fieldPath),
    ]);
  }

  if (!isDefined(relationIdField)) {
    return throwStepFilterConversionError(
      'UNSUPPORTED_FIELD_PATH',
      `The record "${field.name}" points to cannot be read`,
    );
  }

  const relationIdNode = toFieldNode({
    relationFieldUniversalIdentifier: field.universalIdentifier,
    fieldUniversalIdentifier: relationIdField.universalIdentifier,
  });

  if (isRelationIdPath) {
    return { node: relationIdNode, fieldType: FieldMetadataType.UUID };
  }

  const targetField = field.relationTargetFields?.find(
    ({ name }) => name === secondSegment,
  );

  if (!isDefined(targetField)) {
    return throwStepFilterConversionError(
      'UNKNOWN_FIELD',
      `"${path}" is not a field of the related object`,
    );
  }

  if (
    snapshotRead === 'PREVIOUS' ||
    fieldPath.length > 3 ||
    targetField.type === FieldMetadataType.RELATION ||
    targetField.type === FieldMetadataType.MORPH_RELATION
  ) {
    return throwStepFilterConversionError(
      'UNSUPPORTED_FIELD_PATH',
      snapshotRead === 'PREVIOUS'
        ? `"${path}" reads a related record as it was before the event`
        : `"${path}" cannot be read in a condition`,
    );
  }

  const fieldType = getSubFieldType({
    field: targetField,
    subFieldName: thirdSegment,
    path,
  });

  return {
    node: toFieldNode({
      relationFieldUniversalIdentifier: field.universalIdentifier,
      fieldUniversalIdentifier: targetField.universalIdentifier,
      ...(isDefined(thirdSegment) && { subFieldName: thirdSegment }),
    }),
    fieldType,
    // A record without the relation has no value to read, which a boolean field would show as false
    ...(fieldType === FieldMetadataType.BOOLEAN && {
      definednessNode: relationIdNode,
    }),
  };
};

const RAW_READ_FAILURE_REASONS = ['UNKNOWN_FIELD', 'UNSUPPORTED_FIELD_PATH'];

const resolveRecordFieldOperand = ({
  mode,
  ...recordFieldRead
}: RecordFieldRead & { mode: StepFilterConversionMode }): StepFilterOperand => {
  try {
    return resolveKnownRecordFieldOperand(recordFieldRead);
  } catch (error) {
    if (
      mode === 'STRICT' ||
      !(error instanceof CustomError) ||
      !RAW_READ_FAILURE_REASONS.includes(error.code ?? '')
    ) {
      throw error;
    }

    return toEventVariableOperand([
      'properties',
      recordFieldRead.snapshotName,
      ...recordFieldRead.fieldPath,
    ]);
  }
};

// A trigger variable becomes a field of the record where the event has one, and a path of the event anywhere else
export const resolveStepFilterOperand = ({
  variablePath,
  fields,
  event,
  mode,
}: {
  variablePath: string;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
  mode: StepFilterConversionMode;
}): StepFilterOperand => {
  const [stepId, ...segments] = parseStepFilterVariablePath(variablePath) ?? [];

  if (stepId !== TRIGGER_STEP_ID || segments.length === 0) {
    return throwStepFilterConversionError(
      'UNSUPPORTED_VARIABLE',
      `"${variablePath}" is not a value of the trigger`,
    );
  }

  const [propertiesSegment, snapshotName, ...fieldPath] = segments;

  if (
    event.kind !== 'RECORD_EVENT' ||
    propertiesSegment !== 'properties' ||
    (snapshotName !== 'before' && snapshotName !== 'after') ||
    fieldPath.length === 0
  ) {
    return toEventVariableOperand(segments);
  }

  return resolveRecordFieldOperand({
    snapshotName,
    snapshotRead: getRecordSnapshotRead({ event, snapshotName }),
    fieldPath,
    fields,
    mode,
  });
};
