import { CONDITIONAL_EVALUATION_IDENTIFIER_PATTERN } from '@/conditional-evaluation/validate/constants/ConditionalEvaluationIdentifierPattern';
import { EXPRESSION_EVENT_VARIABLE_NAME } from '@/constants/ExpressionEventVariableName';
import { FORBIDDEN_PROPERTY_NAMES } from '@/constants/ForbiddenPropertyNames';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { isExpressionReservedName } from '@/utils/expression/isExpressionReservedName';
import { toFunctionCallNode } from '@/workflow/step-filter-expression/internal/toFunctionCallNode';
import { toLiteralNode } from '@/workflow/step-filter-expression/internal/toLiteralNode';
import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';
import { throwStepFilterConversionError } from '@/workflow/step-filter-expression/internal/throwStepFilterConversionError';
import { isDefined } from '@/utils/validation/isDefined';

export const toEventVariableOperand = (
  segments: string[],
): StepFilterOperand => {
  const forbiddenSegment = segments.find((segment) =>
    FORBIDDEN_PROPERTY_NAMES.has(segment),
  );

  if (isDefined(forbiddenSegment)) {
    return throwStepFilterConversionError({
      reason: 'UNSUPPORTED_VARIABLE',
      message: `"${forbiddenSegment}" cannot be read in a condition`,
    });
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

  if (isWritableAsPath) {
    return {
      node: { ...eventNode, path: [eventNode.path, ...segments].join('.') },
    };
  }

  return {
    node: toFunctionCallNode({
      functionName: 'readPath',
      functionArguments: [eventNode, ...segments.map(toLiteralNode)],
    }),
  };
};
