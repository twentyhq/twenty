import { isNonEmptyString } from '@sniptt/guards';

import { CONDITIONAL_EVALUATION_CONFIGURATION_BY_METADATA_NAME } from '@/conditional-evaluation/common/constants/ConditionalEvaluationConfigurationByMetadataName';
import { type ConditionalEvaluationMetadataName } from '@/conditional-evaluation/common/types/ConditionalEvaluationMetadataName';
import { type ConditionalEvaluationParseResult } from '@/conditional-evaluation/expression-to-nodes/types/ConditionalEvaluationParseResult';
import { findConditionalEvaluationUnsupportedToken } from '@/conditional-evaluation/expression-to-nodes/utils/internal/findConditionalEvaluationUnsupportedToken';
import { resolveConditionalEvaluationRecordFields } from '@/conditional-evaluation/expression-to-nodes/utils/internal/resolveConditionalEvaluationRecordFields';
import { validateConditionalEvaluationNode } from '@/conditional-evaluation/validate/utils/validateConditionalEvaluationNode';
import { EXPRESSION_MAX_LENGTH } from '@/constants/ExpressionMaxLength';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { parseExpressionNode } from '@/utils/expression/parseExpressionNode';
import { isDefined } from '@/utils/validation/isDefined';

export const parseConditionalEvaluationExpression = ({
  expression,
  metadataName,
  fields,
}: {
  expression: string | null | undefined;
  metadataName: ConditionalEvaluationMetadataName;
  // Fields of the object the rule reads through its record variables
  fields: ExpressionFieldDescriptor[];
}): ConditionalEvaluationParseResult => {
  if (!isNonEmptyString(expression) || expression.trim() === '') {
    return { isValid: true, node: null };
  }

  if (expression.length > EXPRESSION_MAX_LENGTH) {
    return {
      isValid: false,
      errorCode: 'EXPRESSION_TOO_LONG',
      errorMessage: `Expression is longer than ${EXPRESSION_MAX_LENGTH} characters`,
    };
  }

  const parsing = parseExpressionNode(expression);

  if (!parsing.isValid) {
    return parsing;
  }

  const unsupportedToken = findConditionalEvaluationUnsupportedToken(
    parsing.node,
  );

  if (isDefined(unsupportedToken)) {
    return {
      isValid: false,
      errorCode: 'INVALID_SYNTAX',
      errorMessage: `Unexpected "${unsupportedToken}"`,
      errorParams: { token: unsupportedToken },
    };
  }

  const validation = validateConditionalEvaluationNode({
    node: parsing.node,
    metadataName,
  });

  if (!validation.isValid || !isDefined(validation.node)) {
    return validation;
  }

  const { recordVariables } =
    CONDITIONAL_EVALUATION_CONFIGURATION_BY_METADATA_NAME[metadataName];

  return resolveConditionalEvaluationRecordFields({
    node: validation.node,
    fields,
    recordVariables,
  });
};
