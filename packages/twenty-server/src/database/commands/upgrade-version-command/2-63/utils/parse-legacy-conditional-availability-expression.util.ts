import {
  CONDITIONAL_EVALUATION_FUNCTIONS,
  type ConditionalEvaluationNode,
  validateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { parseExpressionNodeWithParser } from 'twenty-shared/utils';

import { LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_PARSER_OPTIONS } from 'src/database/commands/upgrade-version-command/2-63/utils/legacy-conditional-availability-expression-parser-options.constant';

const LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_MAX_LENGTH = 2000;

// Names stay as written: today's parser resolves record fields, which a 2.63 rule never did
export const parseLegacyConditionalAvailabilityExpression = (
  expression: string,
):
  | { isValid: true; node: ConditionalEvaluationNode | null }
  | { isValid: false; errorMessage: string } => {
  if (expression.trim() === '') {
    return { isValid: true, node: null };
  }

  if (
    expression.length > LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_MAX_LENGTH
  ) {
    return {
      isValid: false,
      errorMessage: `Expression is longer than ${LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_MAX_LENGTH} characters`,
    };
  }

  const parsing = parseExpressionNodeWithParser({
    expression,
    parserOptions: LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_PARSER_OPTIONS,
    consts: { true: true, false: false },
    functions: { ...CONDITIONAL_EVALUATION_FUNCTIONS },
  });

  if (!parsing.isValid) {
    return { isValid: false, errorMessage: parsing.errorMessage };
  }

  return validateConditionalEvaluationNode({
    node: parsing.node,
    metadataName: 'pageLayoutWidget',
  });
};
