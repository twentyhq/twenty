import {
  type ConditionalEvaluationMetadataName,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';

import {
  isRuleExpression,
  type RuleExpression,
} from '@/sdk/define/validation-rules/rule-expression';

export const validateConditionalAvailability = ({
  metadataName,
  title,
  conditionalAvailability,
}: {
  metadataName: ConditionalEvaluationMetadataName;
  title: string;
  conditionalAvailability?: RuleExpression | string;
}): string[] => {
  const result = parseConditionalEvaluationExpression({
    expression: isRuleExpression(conditionalAvailability)
      ? conditionalAvailability.source
      : conditionalAvailability,
    metadataName,
  });

  return result.isValid
    ? []
    : [
        `${metadataName} "${title}" has an invalid visibility rule: ${result.errorMessage}`,
      ];
};
