import { isString } from '@sniptt/guards';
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
  // Field names are only known to the workspace, so the sync checks the text
  if (isString(conditionalAvailability)) {
    return [];
  }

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
