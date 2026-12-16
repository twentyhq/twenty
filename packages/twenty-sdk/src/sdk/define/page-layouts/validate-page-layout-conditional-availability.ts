import {
  type ConditionalEvaluationMetadataName,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';

export const validatePageLayoutConditionalAvailability = ({
  metadataName,
  title,
  conditionalAvailability,
}: {
  metadataName: ConditionalEvaluationMetadataName;
  title: string;
  conditionalAvailability?: string;
}): string[] => {
  const result = parseConditionalEvaluationExpression({
    expression: conditionalAvailability,
    metadataName,
  });

  return result.isValid
    ? []
    : [
        `${metadataName} "${title}" has an invalid visibility rule: ${result.errorMessage}`,
      ];
};
