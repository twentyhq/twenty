import { EXPRESSION_MAX_LENGTH } from '@/constants/ExpressionMaxLength';
import { type ExpressionBindings } from '@/types/ExpressionBindings';
import { type ExpressionCompilationResult } from '@/types/ExpressionCompilationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { findExpressionAggregationError } from '@/utils/expression/findExpressionAggregationError';
import { getExpressionArgumentCountError } from '@/utils/expression/getExpressionArgumentCountError';
import { findExpressionInternalFunctionError } from '@/utils/expression/internal/findExpressionInternalFunctionError';
import { parseExpressionNode } from '@/utils/expression/parseExpressionNode';
import { isDefined } from '@/utils/validation/isDefined';
import { parseExpression } from '@/utils/expression/parseExpression';
import { resolveExpressionIdentifierPath } from '@/utils/expression/resolveExpressionIdentifierPath';
import { tokenizeExpression } from '@/utils/expression/tokenizeExpression';

export const compileExpression = ({
  expression,
  fields,
  shouldAllowAggregates = false,
  variableRootNames,
  shouldAllowPreviousRelationId,
  shouldAllowInternalFunctions = false,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
  shouldAllowAggregates?: boolean;
  variableRootNames?: string[];
  shouldAllowPreviousRelationId?: boolean;
  shouldAllowInternalFunctions?: boolean;
}): ExpressionCompilationResult => {
  if (expression.trim().length === 0) {
    return {
      isValid: false,
      errorMessage: 'Expression is empty',
      errorCode: 'EMPTY_EXPRESSION',
    };
  }

  if (expression.length > EXPRESSION_MAX_LENGTH) {
    return {
      isValid: false,
      errorMessage: `Expression is longer than ${EXPRESSION_MAX_LENGTH} characters`,
      errorCode: 'EXPRESSION_TOO_LONG',
      errorParams: { maxLength: EXPRESSION_MAX_LENGTH },
    };
  }

  const parseResult = parseExpressionNode(expression);

  if (!parseResult.isValid) {
    return parseResult;
  }

  const { node } = parseResult;

  const meaningfulTokens = tokenizeExpression(expression).filter(
    (token) => token.type !== 'whitespace',
  );
  const spacedMemberDotIndex = meaningfulTokens.findIndex(
    (token, index) =>
      token.type === 'symbol' &&
      token.text === '.' &&
      meaningfulTokens[index - 1]?.type === 'path' &&
      meaningfulTokens[index + 1]?.type === 'path',
  );

  if (spacedMemberDotIndex !== -1) {
    const path = `${meaningfulTokens[spacedMemberDotIndex - 1]?.text}.${meaningfulTokens[spacedMemberDotIndex + 1]?.text}`;

    return {
      isValid: false,
      errorMessage: `Write ${path} without spaces around the dot`,
      errorCode: 'SPACED_MEMBER_DOT',
      errorParams: { path },
    };
  }

  const internalFunctionError = shouldAllowInternalFunctions
    ? undefined
    : findExpressionInternalFunctionError(node);

  if (isDefined(internalFunctionError)) {
    return { isValid: false, ...internalFunctionError };
  }

  const argumentCountError = getExpressionArgumentCountError(node);

  if (isDefined(argumentCountError)) {
    return {
      isValid: false,
      errorCode: 'WRONG_ARGUMENT_COUNT',
      ...argumentCountError,
    };
  }

  const identifierPaths = parseExpression(expression).variables({
    withMembers: true,
  });

  let bindings: ExpressionBindings = {};
  const toManyRelationNameByPath = new Map<string, string>();

  for (const path of identifierPaths) {
    const resolution = resolveExpressionIdentifierPath({
      path,
      fields,
      variableRootNames,
      shouldAllowPreviousRelationId,
    });

    if (!resolution.isResolved) {
      return {
        isValid: false,
        errorMessage: resolution.errorMessage,
        errorCode: resolution.errorCode,
        errorParams: resolution.errorParams,
      };
    }

    bindings = { ...bindings, ...resolution.bindings };

    if (isDefined(resolution.toManyRelationName)) {
      toManyRelationNameByPath.set(path, resolution.toManyRelationName);
    }
  }

  const aggregationError = findExpressionAggregationError({
    node,
    toManyRelationNameByPath,
    shouldAllowAggregates,
  });

  if (isDefined(aggregationError)) {
    return { isValid: false, ...aggregationError };
  }

  return { isValid: true, bindings };
};
