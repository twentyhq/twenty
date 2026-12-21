import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined, listExpressionFieldNodes } from 'twenty-shared/utils';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

type ConditionalAvailabilityRule = {
  conditionalAvailability?: ConditionalEvaluationNode | null;
};

type ConditionalAvailabilityOperations = {
  flatEntityToCreate: Partial<Record<string, ConditionalAvailabilityRule>>;
  flatEntityToUpdate: Partial<Record<string, ConditionalAvailabilityRule>>;
};

export const getConditionalAvailabilityFieldApplicationIds = ({
  flatFieldMetadataMaps,
  conditionalAvailabilityOperations,
}: {
  flatFieldMetadataMaps:
    | {
        byUniversalIdentifier: Partial<
          Record<string, Pick<FlatFieldMetadata, 'applicationId'>>
        >;
      }
    | undefined;
  conditionalAvailabilityOperations: (
    | ConditionalAvailabilityOperations
    | undefined
  )[];
}): string[] => {
  if (!isDefined(flatFieldMetadataMaps)) {
    return [];
  }

  const applicationIds = new Set<string>();

  for (const operations of conditionalAvailabilityOperations) {
    for (const flatEntity of [
      ...Object.values(operations?.flatEntityToCreate ?? {}),
      ...Object.values(operations?.flatEntityToUpdate ?? {}),
    ]) {
      if (!isDefined(flatEntity?.conditionalAvailability)) {
        continue;
      }

      for (const {
        fieldUniversalIdentifier,
        relationFieldUniversalIdentifier,
      } of listExpressionFieldNodes(flatEntity.conditionalAvailability)) {
        for (const universalIdentifier of [
          fieldUniversalIdentifier,
          relationFieldUniversalIdentifier,
        ]) {
          const readField = isDefined(universalIdentifier)
            ? flatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier]
            : undefined;

          if (isDefined(readField)) {
            applicationIds.add(readField.applicationId);
          }
        }
      }
    }
  }

  return [...applicationIds];
};
