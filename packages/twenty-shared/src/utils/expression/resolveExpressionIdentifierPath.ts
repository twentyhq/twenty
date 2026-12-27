import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { compositeTypeDefinitions } from '@/types/composite-types/composite-type-definitions';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { type ExpressionBindings } from '@/types/ExpressionBindings';
import { type ExpressionErrorCode } from '@/types/ExpressionErrorCode';
import { type ExpressionErrorParams } from '@/types/ExpressionErrorParams';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { isDefined } from '@/utils/validation/isDefined';

const RELATION_TARGET_ID_FIELD_NAME = 'id';

type ExpressionIdentifierPathError = {
  errorMessage: string;
  errorCode: ExpressionErrorCode;
  errorParams: ExpressionErrorParams;
};

type ResolveExpressionIdentifierPathResult =
  | {
      isResolved: true;
      bindings: ExpressionBindings;
      toManyRelationName?: string;
    }
  | ({ isResolved: false } & ExpressionIdentifierPathError);

const resolveSubfieldSegments = ({
  field,
  subfieldSegments,
  path,
}: {
  field: ExpressionFieldDescriptor;
  subfieldSegments: string[];
  path: string;
}): ExpressionIdentifierPathError | null => {
  if (subfieldSegments.length === 0) {
    return null;
  }

  const compositeType = compositeTypeDefinitions.get(field.type);

  if (!isDefined(compositeType) || subfieldSegments.length > 1) {
    return {
      errorMessage: `"${path}" goes deeper than the field "${field.name}" allows`,
      errorCode: 'SUBFIELD_TOO_DEEP',
      errorParams: { path, fieldName: field.name },
    };
  }

  const subfieldName = subfieldSegments[0];

  const isKnownSubfield = compositeType.properties.some(
    (property) => property.name === subfieldName,
  );

  return isKnownSubfield
    ? null
    : {
        errorMessage: `"${subfieldName}" is not a subfield of "${field.name}"`,
        errorCode: 'UNKNOWN_SUBFIELD',
        errorParams: { subfieldName, fieldName: field.name },
      };
};

const buildNotAValueError = (path: string): ExpressionIdentifierPathError => ({
  errorMessage: `"${path}" is not a value`,
  errorCode: 'NOT_A_VALUE',
  errorParams: { path },
});

const resolvePreviousValuePath = ({
  path,
  memberSegments,
  fields,
  shouldAllowPreviousRelationId,
}: {
  path: string;
  memberSegments: string[];
  fields: ExpressionFieldDescriptor[];
  shouldAllowPreviousRelationId: boolean;
}): ResolveExpressionIdentifierPathResult => {
  const [fieldSegment, ...subfieldSegments] = memberSegments;

  if (!isDefined(fieldSegment)) {
    return { isResolved: false, ...buildNotAValueError(path) };
  }

  const field = fields.find(
    (candidateField) => candidateField.name === fieldSegment,
  );

  if (!isDefined(field)) {
    return {
      isResolved: false,
      errorMessage: `Unknown field "${fieldSegment}"`,
      errorCode: 'UNKNOWN_FIELD',
      errorParams: { fieldName: fieldSegment },
    };
  }

  if (
    field.type === FieldMetadataType.RELATION ||
    field.type === FieldMetadataType.MORPH_RELATION
  ) {
    const [targetFieldSegment, ...targetSubfieldSegments] = subfieldSegments;
    const targetIdField = field.relationTargetFields?.find(
      (targetField) => targetField.name === RELATION_TARGET_ID_FIELD_NAME,
    );
    const previousRelationPath = `${EXPRESSION_PREVIOUS_VARIABLE_NAME}.${fieldSegment}`;

    // The previous record still holds the id it pointed to, but nothing of the record behind it
    return shouldAllowPreviousRelationId &&
      field.type === FieldMetadataType.RELATION &&
      field.relationType === RelationType.MANY_TO_ONE &&
      isDefined(targetIdField) &&
      targetFieldSegment === RELATION_TARGET_ID_FIELD_NAME &&
      targetSubfieldSegments.length === 0
      ? {
          isResolved: true,
          bindings: {
            [previousRelationPath]: field.universalIdentifier,
            [`${previousRelationPath}.${RELATION_TARGET_ID_FIELD_NAME}`]:
              targetIdField.universalIdentifier,
          },
        }
      : {
          isResolved: false,
          errorMessage: `"${path}" reads a relation, but previous values only cover this record's own fields`,
          errorCode: 'PREVIOUS_VALUE_OF_RELATION',
          errorParams: { path },
        };
  }

  const subfieldError = resolveSubfieldSegments({
    field,
    subfieldSegments,
    path,
  });

  return !isDefined(subfieldError)
    ? {
        isResolved: true,
        bindings: {
          [`${EXPRESSION_PREVIOUS_VARIABLE_NAME}.${fieldSegment}`]:
            field.universalIdentifier,
        },
      }
    : { isResolved: false, ...subfieldError };
};

export const resolveExpressionIdentifierPath = ({
  path,
  fields,
  variableRootNames = [],
  shouldAllowPreviousRelationId = false,
}: {
  path: string;
  fields: ExpressionFieldDescriptor[];
  variableRootNames?: string[];
  // Only an evaluation that shapes the previous record's relations can read their id
  shouldAllowPreviousRelationId?: boolean;
}): ResolveExpressionIdentifierPathResult => {
  const [rootSegment, ...memberSegments] = path.split('.');

  if (!isDefined(rootSegment)) {
    return { isResolved: false, ...buildNotAValueError(path) };
  }

  if (rootSegment === EXPRESSION_NOW_VARIABLE_NAME) {
    return memberSegments.length === 0
      ? { isResolved: true, bindings: {} }
      : { isResolved: false, ...buildNotAValueError(path) };
  }

  if (variableRootNames.includes(rootSegment)) {
    return { isResolved: true, bindings: {} };
  }

  if (rootSegment === EXPRESSION_PREVIOUS_VARIABLE_NAME) {
    return resolvePreviousValuePath({
      path,
      memberSegments,
      fields,
      shouldAllowPreviousRelationId,
    });
  }

  const rootField = fields.find((field) => field.name === rootSegment);

  if (!isDefined(rootField)) {
    return {
      isResolved: false,
      errorMessage: `Unknown field "${rootSegment}"`,
      errorCode: 'UNKNOWN_FIELD',
      errorParams: { fieldName: rootSegment },
    };
  }

  const isRelationField =
    rootField.type === FieldMetadataType.RELATION ||
    rootField.type === FieldMetadataType.MORPH_RELATION;

  if (!isRelationField) {
    const subfieldError = resolveSubfieldSegments({
      field: rootField,
      subfieldSegments: memberSegments,
      path,
    });

    return !isDefined(subfieldError)
      ? {
          isResolved: true,
          bindings: { [rootSegment]: rootField.universalIdentifier },
        }
      : { isResolved: false, ...subfieldError };
  }

  const isToManyRelation =
    rootField.type === FieldMetadataType.RELATION &&
    rootField.relationType === RelationType.ONE_TO_MANY;
  // Only an aggregate over the relation may read a one-to-many path
  const isReadableRelation =
    rootField.type === FieldMetadataType.RELATION &&
    (rootField.relationType === RelationType.MANY_TO_ONE || isToManyRelation);

  if (!isReadableRelation || !isDefined(rootField.relationTargetFields)) {
    return {
      isResolved: false,
      errorMessage: `"${rootSegment}" is not a to-one relation`,
      errorCode: 'NOT_A_TO_ONE_RELATION',
      errorParams: { fieldName: rootSegment },
    };
  }

  const toManyRelationName = isToManyRelation ? rootSegment : undefined;
  const [targetFieldSegment, ...targetSubfieldSegments] = memberSegments;

  if (!isDefined(targetFieldSegment)) {
    return {
      isResolved: true,
      bindings: { [rootSegment]: rootField.universalIdentifier },
      toManyRelationName,
    };
  }

  const targetField = rootField.relationTargetFields.find(
    (field) => field.name === targetFieldSegment,
  );

  if (!isDefined(targetField)) {
    return {
      isResolved: false,
      errorMessage: `Unknown field "${targetFieldSegment}" on "${rootSegment}"`,
      errorCode: 'UNKNOWN_RELATION_TARGET_FIELD',
      errorParams: {
        fieldName: targetFieldSegment,
        relationFieldName: rootSegment,
      },
    };
  }

  if (
    targetField.type === FieldMetadataType.RELATION ||
    targetField.type === FieldMetadataType.MORPH_RELATION
  ) {
    return {
      isResolved: false,
      errorMessage: `"${path}" goes more than one relation deep`,
      errorCode: 'RELATION_TOO_DEEP',
      errorParams: { path },
    };
  }

  const subfieldError = resolveSubfieldSegments({
    field: targetField,
    subfieldSegments: targetSubfieldSegments,
    path,
  });

  return !isDefined(subfieldError)
    ? {
        isResolved: true,
        bindings: {
          [rootSegment]: rootField.universalIdentifier,
          [`${rootSegment}.${targetFieldSegment}`]:
            targetField.universalIdentifier,
        },
        toManyRelationName,
      }
    : { isResolved: false, ...subfieldError };
};
