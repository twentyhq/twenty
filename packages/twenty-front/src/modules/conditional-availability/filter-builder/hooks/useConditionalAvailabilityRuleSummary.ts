import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { getConditionalAvailabilityRuleSummary } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityRuleSummary';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

export const useConditionalAvailabilityRuleSummary = ({
  conditionalAvailability,
  objectMetadataId,
}: {
  conditionalAvailability: ConditionalEvaluationNode | null | undefined;
  objectMetadataId: string | null | undefined;
}): string | null => {
  const filterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId,
  });

  return isDefined(conditionalAvailability)
    ? getConditionalAvailabilityRuleSummary({
        conditionalAvailability,
        filterFields,
      })
    : null;
};
