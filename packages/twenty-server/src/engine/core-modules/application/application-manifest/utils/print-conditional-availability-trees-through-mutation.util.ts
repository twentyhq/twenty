import { isString } from '@sniptt/guards';
import { parseConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';
import {
  fastDeepEqual,
  isDefined,
  isNonEmptyArray,
  printStoredExpressionTree,
} from 'twenty-shared/utils';

import { buildObjectUniversalIdentifierByParentUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/build-object-universal-identifier-by-parent-universal-identifier.util';
import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';
import { listManifestEntitiesWithConditionalAvailability } from 'src/engine/core-modules/application/application-manifest/utils/list-manifest-entities-with-conditional-availability.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

export const printConditionalAvailabilityTreesThroughMutation = ({
  manifestToMutate,
  allFlatEntityMaps,
}: {
  manifestToMutate: Parameters<
    typeof listManifestEntitiesWithConditionalAvailability
  >[0];
  allFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    | 'flatFieldMetadataMaps'
    | 'flatObjectMetadataMaps'
    | 'flatPageLayoutMaps'
    | 'flatPageLayoutTabMaps'
    | 'flatViewMaps'
  >;
}): void => {
  const entitiesWithConditionalAvailability =
    listManifestEntitiesWithConditionalAvailability(manifestToMutate);

  if (!isNonEmptyArray(entitiesWithConditionalAvailability)) {
    return;
  }

  const objectUniversalIdentifierByParentUniversalIdentifier =
    buildObjectUniversalIdentifierByParentUniversalIdentifier({
      allFlatEntityMapsList: [allFlatEntityMaps],
      createdObjectMetadatas: [],
    });

  for (const {
    metadataName,
    entityManifest,
    parentUniversalIdentifier,
  } of entitiesWithConditionalAvailability) {
    const { conditionalAvailability } = entityManifest;

    if (isString(conditionalAvailability)) {
      continue;
    }

    const objectUniversalIdentifier =
      objectUniversalIdentifierByParentUniversalIdentifier.get(
        parentUniversalIdentifier,
      );
    const fields = isDefined(objectUniversalIdentifier)
      ? listDatabaseEventTriggerManifestConditionFields({
          lookup: {
            objectMaps: [allFlatEntityMaps.flatObjectMetadataMaps],
            fieldMaps: [allFlatEntityMaps.flatFieldMetadataMaps],
          },
          objectUniversalIdentifier,
        })
      : [];

    const expression = printStoredExpressionTree({
      tree: conditionalAvailability,
      fields,
    });
    const parseResult = parseConditionalEvaluationExpression({
      expression,
      metadataName,
      fields,
    });

    // A rule reading a deleted field has no text that would install back, so it stays a tree
    if (
      isDefined(expression) &&
      parseResult.isValid &&
      fastDeepEqual(parseResult.node, conditionalAvailability)
    ) {
      entityManifest.conditionalAvailability = expression;
    }
  }
};
