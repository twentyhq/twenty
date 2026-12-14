import { isNonEmptyString } from '@sniptt/guards';
import { type Expression } from 'expr-eval-fork';

import { type ConditionalEvaluationMetadataName } from '@/conditional-evaluation/common/types/ConditionalEvaluationMetadataName';
import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { CONDITIONAL_EVALUATION_EXPRESSION_MAX_LENGTH } from '@/conditional-evaluation/expression-to-nodes/constants/ConditionalEvaluationExpressionMaxLength';
import { type ConditionalEvaluationParseResult } from '@/conditional-evaluation/expression-to-nodes/types/ConditionalEvaluationParseResult';
import { conditionalEvaluationStrictParser } from '@/conditional-evaluation/expression-to-nodes/utils/conditionalEvaluationStrictParser';
import { toConditionalEvaluationNode } from '@/conditional-evaluation/expression-to-nodes/utils/toConditionalEvaluationNode';
import { listConditionalEvaluationNodes } from '@/conditional-evaluation/validate/utils/listConditionalEvaluationNodes';
import { validateConditionalEvaluationNode } from '@/conditional-evaluation/validate/utils/validateConditionalEvaluationNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { getExpressionSyntaxError } from '@/utils/expression/getExpressionSyntaxError';
import { resolveExpressionFieldReferences } from '@/utils/expression/resolveExpressionFieldReferences';
import { resolveExpressionIdentifierPath } from '@/utils/expression/resolveExpressionIdentifierPath';
import { isDefined } from '@/utils/validation/isDefined';

const CURRENT_RECORD_VARIABLE_NAME = 'currentRecord';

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

const findCurrentRecordPathError = ({
  node,
  fields,
}: {
  node: ConditionalEvaluationNode;
  fields: ExpressionFieldDescriptor[];
}): ConditionalEvaluationParseResult | undefined => {
  for (const currentNode of listConditionalEvaluationNodes({ node })) {
    if (currentNode.type !== 'VARIABLE') {
      continue;
    }

    const [variableName, ...fieldPath] = currentNode.path.split('.');

    if (
      variableName !== CURRENT_RECORD_VARIABLE_NAME ||
      fieldPath.length === 0
    ) {
      continue;
    }

    const resolution = resolveExpressionIdentifierPath({
      path: fieldPath.join('.'),
      fields,
    });

    if (!resolution.isResolved) {
      const { errorMessage, errorCode, errorParams } = resolution;

      return { isValid: false, errorMessage, errorCode, errorParams };
    }

    if (isDefined(resolution.toManyRelationName)) {
      return {
        isValid: false,
        errorMessage: `"${resolution.toManyRelationName}" is not a to-one relation`,
        errorCode: 'NOT_A_TO_ONE_RELATION',
        errorParams: { fieldName: resolution.toManyRelationName },
      };
    }
  }

  return undefined;
};

export const parseConditionalEvaluationExpression = ({
  expression,
  metadataName,
  fields,
}: {
  expression: string | null | undefined;
  metadataName: ConditionalEvaluationMetadataName;
  // Without them, only the syntax and the variable names are checked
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
    findCurrentRecordPathError({ node: validationResult.node, fields }) ??
    validateConditionalEvaluationNode({
      node: resolveExpressionFieldReferences({
        node: validationResult.node,
        fields,
        recordVariableName: CURRENT_RECORD_VARIABLE_NAME,
      }),
      metadataName,
    })
  );
};
