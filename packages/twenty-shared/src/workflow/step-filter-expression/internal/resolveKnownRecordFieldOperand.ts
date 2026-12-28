import { EXPRESSION_EVENT_VARIABLE_NAME } from '@/constants/ExpressionEventVariableName';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { compositeTypeDefinitions } from '@/types/composite-types/composite-type-definitions';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { computeRelationGqlFieldJoinColumnName } from '@/utils/fieldMetadata/compute-relation-gql-field-join-column-name';
import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';
import { type StepFilterRecordFieldRead } from '@/workflow/step-filter-expression/internal/StepFilterRecordFieldRead';
import { throwStepFilterConversionError } from '@/workflow/step-filter-expression/internal/throwStepFilterConversionError';
import { toEventVariableOperand } from '@/workflow/step-filter-expression/internal/toEventVariableOperand';
import { isDefined } from '@/utils/validation/isDefined';

const RELATION_TARGET_ID_FIELD_NAME = 'id';

const getSubFieldType = ({
  field,
  subFieldName,
  path,
}: {
  field: Pick<ExpressionFieldDescriptor, 'type'>;
  subFieldName: string | undefined;
  path: string;
}): FieldMetadataType | undefined => {
  if (!isDefined(subFieldName)) {
    return field.type;
  }

  const subField = compositeTypeDefinitions
    .get(field.type)
    ?.properties.find((property) => property.name === subFieldName);

  if (!isDefined(subField)) {
    return throwStepFilterConversionError({
      reason: 'UNSUPPORTED_FIELD_PATH',
      message: `"${path}" reads inside the value of a field`,
    });
  }

  return subField.type;
};

const isManyToOneRelation = (
  field: Pick<ExpressionFieldDescriptor, 'type' | 'relationType'>,
) =>
  field.type === FieldMetadataType.RELATION &&
  field.relationType === RelationType.MANY_TO_ONE;

export const resolveKnownRecordFieldOperand = ({
  snapshotName,
  snapshotRead,
  fieldPath,
  fields,
}: StepFilterRecordFieldRead): StepFilterOperand => {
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
    return throwStepFilterConversionError({
      reason: 'UNKNOWN_FIELD',
      message: `"${path}" is not a field of the object`,
    });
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
      return throwStepFilterConversionError({
        reason: 'UNSUPPORTED_FIELD_PATH',
        message: `"${path}" cannot be read in a condition`,
      });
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
    return throwStepFilterConversionError({
      reason: 'UNSUPPORTED_FIELD_PATH',
      message: `The record "${field.name}" points to cannot be read`,
    });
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
    return throwStepFilterConversionError({
      reason: 'UNKNOWN_FIELD',
      message: `"${path}" is not a field of the related object`,
    });
  }

  if (
    snapshotRead === 'PREVIOUS' ||
    fieldPath.length > 3 ||
    targetField.type === FieldMetadataType.RELATION ||
    targetField.type === FieldMetadataType.MORPH_RELATION
  ) {
    return throwStepFilterConversionError({
      reason: 'UNSUPPORTED_FIELD_PATH',
      message:
        snapshotRead === 'PREVIOUS'
          ? `"${path}" reads a related record as it was before the event`
          : `"${path}" cannot be read in a condition`,
    });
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
