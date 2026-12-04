import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionNodeParseResult } from '@/expression/types/ExpressionNodeParseResult';
import { getExpressionNodeChildren } from '@/expression/utils/internal/getExpressionNodeChildren';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { resolveExpressionIdentifierPath } from '@/utils/expression/resolveExpressionIdentifierPath';
import { isDefined } from '@/utils/validation/isDefined';

type RecordPathError = Extract<ExpressionNodeParseResult, { isValid: false }>;

const findRecordPathError = ({
  path,
  fields,
  recordVariables,
}: {
  path: string;
  fields: ExpressionFieldDescriptor[];
  recordVariables: readonly string[];
}): RecordPathError | undefined => {
  const [recordVariable, ...fieldSegments] = path.split('.');

  if (
    !isDefined(recordVariable) ||
    !recordVariables.includes(recordVariable) ||
    fieldSegments.length === 0
  ) {
    return undefined;
  }

  const [fieldName] = fieldSegments;

  if (
    fieldName === EXPRESSION_NOW_VARIABLE_NAME ||
    fieldName === EXPRESSION_PREVIOUS_VARIABLE_NAME
  ) {
    return {
      isValid: false,
      errorMessage: `Unknown field "${fieldName}"`,
      errorCode: 'UNKNOWN_FIELD',
      errorParams: { fieldName },
    };
  }

  const resolution = resolveExpressionIdentifierPath({
    path: fieldSegments.join('.'),
    fields,
  });

  if (!resolution.isResolved) {
    return {
      isValid: false,
      errorMessage: resolution.errorMessage,
      errorCode: resolution.errorCode,
      errorParams: resolution.errorParams,
    };
  }

  return isDefined(resolution.toManyRelationName)
    ? {
        isValid: false,
        errorMessage: `"${resolution.toManyRelationName}" is not a to-one relation`,
        errorCode: 'NOT_A_TO_ONE_RELATION',
        errorParams: { fieldName: resolution.toManyRelationName },
      }
    : undefined;
};

export const findConditionalEvaluationRecordPathError = ({
  node,
  fields,
  recordVariables,
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  recordVariables: readonly string[];
}): RecordPathError | undefined =>
  node.type === 'VARIABLE'
    ? findRecordPathError({ path: node.path, fields, recordVariables })
    : getExpressionNodeChildren(node)
        .map((childNode) =>
          findConditionalEvaluationRecordPathError({
            node: childNode,
            fields,
            recordVariables,
          }),
        )
        .find(isDefined);
