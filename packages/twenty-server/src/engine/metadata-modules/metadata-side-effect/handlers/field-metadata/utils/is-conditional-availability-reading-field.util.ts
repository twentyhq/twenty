import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined, listExpressionFieldNodes } from 'twenty-shared/utils';

export const isConditionalAvailabilityReadingField = ({
  conditionalAvailability,
  fieldMetadataUniversalIdentifier,
}: {
  conditionalAvailability: ConditionalEvaluationNode | null | undefined;
  fieldMetadataUniversalIdentifier: string;
}): boolean =>
  isDefined(conditionalAvailability) &&
  listExpressionFieldNodes(conditionalAvailability).some(
    ({ fieldUniversalIdentifier, relationFieldUniversalIdentifier }) =>
      fieldUniversalIdentifier === fieldMetadataUniversalIdentifier ||
      relationFieldUniversalIdentifier === fieldMetadataUniversalIdentifier,
  );
