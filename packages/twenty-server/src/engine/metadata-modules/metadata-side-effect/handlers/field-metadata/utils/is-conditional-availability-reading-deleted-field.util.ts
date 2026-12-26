import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined, listExpressionFieldNodes } from 'twenty-shared/utils';

export const isConditionalAvailabilityReadingDeletedField = ({
  conditionalAvailability,
  deletedFieldMetadataUniversalIdentifiers,
}: {
  conditionalAvailability: ConditionalEvaluationNode | null | undefined;
  deletedFieldMetadataUniversalIdentifiers: Set<string>;
}): boolean =>
  isDefined(conditionalAvailability) &&
  listExpressionFieldNodes(conditionalAvailability).some(
    ({ fieldUniversalIdentifier, relationFieldUniversalIdentifier }) =>
      deletedFieldMetadataUniversalIdentifiers.has(fieldUniversalIdentifier) ||
      (isDefined(relationFieldUniversalIdentifier) &&
        deletedFieldMetadataUniversalIdentifiers.has(
          relationFieldUniversalIdentifier,
        )),
  );
