import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined, printStoredExpressionTree } from 'twenty-shared/utils';

import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

export const printFlatConditionalAvailability = ({
  conditionalAvailability,
  objectUniversalIdentifier,
  allFlatEntityMaps,
}: {
  conditionalAvailability: ConditionalEvaluationNode | null;
  objectUniversalIdentifier: string | null | undefined;
  allFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
  >;
}): string | undefined =>
  printStoredExpressionTree({
    tree: conditionalAvailability,
    fields: isDefined(objectUniversalIdentifier)
      ? listDatabaseEventTriggerManifestConditionFields({
          lookup: {
            objectMaps: [allFlatEntityMaps.flatObjectMetadataMaps],
            fieldMaps: [allFlatEntityMaps.flatFieldMetadataMaps],
          },
          objectUniversalIdentifier,
          shouldIncludeInactiveFields: true,
        })
      : [],
  });
