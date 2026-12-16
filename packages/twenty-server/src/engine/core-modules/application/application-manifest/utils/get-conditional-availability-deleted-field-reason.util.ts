import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { listValidationRuleReadFieldUniversalIdentifiers } from 'src/engine/metadata-modules/validation-rule/utils/list-validation-rule-read-field-universal-identifiers.util';

// Deleting a field keeps it in the tree, but the pulled rule would not compile
export const getConditionalAvailabilityDeletedFieldReason = ({
  conditionalAvailability,
  allFlatEntityMaps,
}: {
  conditionalAvailability: ConditionalEvaluationNode | null;
  allFlatEntityMaps: Pick<AllFlatEntityMaps, 'flatFieldMetadataMaps'>;
}): string | undefined =>
  listValidationRuleReadFieldUniversalIdentifiers({
    tree: conditionalAvailability,
  }).some(
    (fieldUniversalIdentifier) =>
      !isDefined(
        allFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
          fieldUniversalIdentifier
        ],
      ),
  )
    ? 'The visibility rule reads a field that no longer exists in this workspace.'
    : undefined;
