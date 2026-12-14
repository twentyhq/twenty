import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
  validateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';

export const validatePageLayoutConditionalAvailability = ({
  metadataName,
  title,
  conditionalAvailability,
}: {
  metadataName: ConditionalEvaluationMetadataName;
  title: string;
  conditionalAvailability?: ConditionalEvaluationNode | string;
}): string[] => {
  const result = validateConditionalEvaluationNode({
    metadataName,
    node: conditionalAvailability,
  });

  return result.isValid
    ? []
    : [
        `${metadataName} "${title}" has an invalid visibility rule: ${result.errorMessage}`,
      ];
};
