import { isNonEmptyString } from '@sniptt/guards';
import { type Expression } from 'expr-eval-fork';

import { type ConditionalEvaluationMetadataName } from '@/conditional-evaluation/common/types/ConditionalEvaluationMetadataName';
import { CONDITIONAL_EVALUATION_CURRENT_RECORD_VARIABLE_NAME } from '@/conditional-evaluation/expression-to-nodes/constants/ConditionalEvaluationCurrentRecordVariableName';
import { CONDITIONAL_EVALUATION_EXPRESSION_MAX_LENGTH } from '@/conditional-evaluation/expression-to-nodes/constants/ConditionalEvaluationExpressionMaxLength';
import { type ConditionalEvaluationParseResult } from '@/conditional-evaluation/expression-to-nodes/types/ConditionalEvaluationParseResult';
import { findConditionalEvaluationCurrentRecordPathError } from '@/conditional-evaluation/expression-to-nodes/utils/findConditionalEvaluationCurrentRecordPathError';
import { conditionalEvaluationStrictParser } from '@/conditional-evaluation/expression-to-nodes/utils/conditionalEvaluationStrictParser';
import { toConditionalEvaluationNode } from '@/conditional-evaluation/expression-to-nodes/utils/toConditionalEvaluationNode';
import { validateConditionalEvaluationNode } from '@/conditional-evaluation/validate/utils/validateConditionalEvaluationNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { getExpressionSyntaxError } from '@/utils/expression/getExpressionSyntaxError';
import { resolveExpressionFieldReferences } from '@/utils/expression/resolveExpressionFieldReferences';
import { isDefined } from '@/utils/validation/isDefined';

const safeParseExpression = ({
  expression,
}: {
  expression: string;
}): { parsedExpression: Expression } | { error: unknown } => {
  try {
    return {
      parsedExpression: conditionalEvaluationStrictParser.parse(expression),
    };
  } catch (error) {
    return { error };
  }
};

export const parseConditionalEvaluationExpression = ({
  expression,
  metadataName,
  fields,
}: {
  expression: string | null | undefined;
  metadataName: ConditionalEvaluationMetadataName;
  fields?: ExpressionFieldDescriptor[];
}): ConditionalEvaluationParseResult => {
  if (!isNonEmptyString(expression) || expression.trim() === '') {
    return { isValid: true, node: null };
  }

  if (expression.length > CONDITIONAL_EVALUATION_EXPRESSION_MAX_LENGTH) {
    return {
      isValid: false,
      errorCode: 'EXPRESSION_TOO_LONG',
      errorMessage: `Expression is longer than ${CONDITIONAL_EVALUATION_EXPRESSION_MAX_LENGTH} characters`,
      errorParams: {
        maxLength: CONDITIONAL_EVALUATION_EXPRESSION_MAX_LENGTH,
      },
    };
  }

  const parseResult = safeParseExpression({ expression });

  if ('error' in parseResult) {
    return {
      isValid: false,
      ...getExpressionSyntaxError({ expression, error: parseResult.error }),
    };
  }

  const nodeResult = toConditionalEvaluationNode({
    instructions: parseResult.parsedExpression.tokens,
  });

  if ('unexpectedToken' in nodeResult) {
    return {
      isValid: false,
      errorCode: 'INVALID_SYNTAX',
      errorMessage: `Unexpected "${nodeResult.unexpectedToken}"`,
      errorParams: { token: nodeResult.unexpectedToken },
    };
  }

  const validationResult = validateConditionalEvaluationNode({
    node: nodeResult.node,
    metadataName,
  });

  if (
    !validationResult.isValid ||
    !isDefined(validationResult.node) ||
    !isDefined(fields)
  ) {
    return validationResult;
  }

  return (
    findConditionalEvaluationCurrentRecordPathError({
      node: validationResult.node,
      fields,
    }) ??
    validateConditionalEvaluationNode({
      node: resolveExpressionFieldReferences({
        node: validationResult.node,
        fields,
        recordVariableName: CONDITIONAL_EVALUATION_CURRENT_RECORD_VARIABLE_NAME,
      }),
      metadataName,
    })
  );
};
