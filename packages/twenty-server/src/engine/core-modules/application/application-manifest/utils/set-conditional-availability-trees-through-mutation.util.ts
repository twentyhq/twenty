import { isString } from '@sniptt/guards';
import { parseConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type DatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { buildObjectUniversalIdentifierByParentUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/build-object-universal-identifier-by-parent-universal-identifier.util';
import { isSavedValidationRuleTreeRenamedFromManifest } from 'src/engine/core-modules/application/application-manifest/utils/is-saved-validation-rule-tree-renamed-from-manifest.util';
import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';
import { listManifestEntitiesWithConditionalAvailability } from 'src/engine/core-modules/application/application-manifest/utils/list-manifest-entities-with-conditional-availability.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';

export const setConditionalAvailabilityTreesThroughMutation = ({
  manifest,
  databaseEventTriggerManifestLookup,
  ownerFlatApplication,
  existingAllFlatEntityMaps,
  allUniversalFlatEntityMapsToMutate,
}: {
  manifest: Parameters<
    typeof listManifestEntitiesWithConditionalAvailability
  >[0];
  databaseEventTriggerManifestLookup: DatabaseEventTriggerManifestLookup;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  existingAllFlatEntityMaps: AllFlatEntityMaps;
  allUniversalFlatEntityMapsToMutate: AllFlatEntityMaps;
}): void => {
  const entitiesWithConditionalAvailability =
    listManifestEntitiesWithConditionalAvailability(manifest);

  if (!isNonEmptyArray(entitiesWithConditionalAvailability)) {
    return;
  }

  const createdObjectMetadatas = Object.values(
    allUniversalFlatEntityMapsToMutate.flatObjectMetadataMaps
      .byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      ({ universalIdentifier }) =>
        !isDefined(
          existingAllFlatEntityMaps.flatObjectMetadataMaps
            .byUniversalIdentifier[universalIdentifier],
        ),
    );

  const objectUniversalIdentifierByParentUniversalIdentifier =
    buildObjectUniversalIdentifierByParentUniversalIdentifier({
      allFlatEntityMapsList: [
        existingAllFlatEntityMaps,
        allUniversalFlatEntityMapsToMutate,
      ],
      createdObjectMetadatas,
    });

  for (const {
    metadataName,
    entityManifest: { universalIdentifier, conditionalAvailability },
    label,
    parentUniversalIdentifier,
  } of entitiesWithConditionalAvailability) {
    const flatEntityMapsKey = getMetadataFlatEntityMapsKey(metadataName);
    const universalFlatEntity =
      allUniversalFlatEntityMapsToMutate[flatEntityMapsKey]
        .byUniversalIdentifier[universalIdentifier];

    if (!isString(conditionalAvailability) || !isDefined(universalFlatEntity)) {
      continue;
    }

    const objectUniversalIdentifier =
      objectUniversalIdentifierByParentUniversalIdentifier.get(
        parentUniversalIdentifier,
      );

    const parseResult = parseConditionalEvaluationExpression({
      expression: conditionalAvailability,
      metadataName,
      fields: isDefined(objectUniversalIdentifier)
        ? listDatabaseEventTriggerManifestConditionFields({
            lookup: databaseEventTriggerManifestLookup,
            objectUniversalIdentifier,
          })
        : [],
    });

    if (parseResult.isValid) {
      universalFlatEntity.conditionalAvailability = parseResult.node;
      continue;
    }

    const savedTree =
      existingAllFlatEntityMaps[flatEntityMapsKey].byUniversalIdentifier[
        universalIdentifier
      ]?.conditionalAvailability;

    // A workspace can deactivate a field the rule reads, which must not block the app's next sync
    if (
      isDefined(savedTree) &&
      isSavedValidationRuleTreeRenamedFromManifest({
        manifestExpression: conditionalAvailability,
        savedTree,
        ownerFlatApplication,
        existingAllFlatEntityMaps,
      })
    ) {
      universalFlatEntity.conditionalAvailability = savedTree;
      continue;
    }

    throw new ApplicationException(
      `${metadataName} "${label ?? universalIdentifier}" has an invalid visibility rule: ${parseResult.errorMessage}`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }
};
