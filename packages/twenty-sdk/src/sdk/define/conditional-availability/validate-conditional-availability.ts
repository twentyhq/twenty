import { isString } from '@sniptt/guards';
import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
  validateConditionalEvaluationNode,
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
  conditionalAvailability?: ConditionalEvaluationNode | RuleExpression | string;
}): string[] => {
  const rule = isRuleExpression(conditionalAvailability)
    ? conditionalAvailability.source
    : conditionalAvailability;
  const result = isString(rule)
    ? parseConditionalEvaluationExpression({
        expression: rule,
        metadataName,
      })
    : validateConditionalEvaluationNode({
        metadataName,
        node: rule,
      });

  return result.isValid
    ? []
    : [
        `${metadataName} "${title}" has an invalid visibility rule: ${result.errorMessage}`,
      ];
};
