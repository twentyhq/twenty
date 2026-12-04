import { isString } from '@sniptt/guards';
import { type PageLayoutTabManifest } from 'twenty-shared/application';
import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import { buildDatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/utils/build-database-event-trigger-manifest-lookup.util';
import { isSavedValidationRuleTreeRenamedFromManifest } from 'src/engine/core-modules/application/application-manifest/utils/is-saved-validation-rule-tree-renamed-from-manifest.util';
import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';

export const resolveManifestConditionalAvailabilityOrThrow = ({
  manifest: { universalIdentifier, title, conditionalAvailability },
  metadataName,
  pageLayoutUniversalIdentifier,
  ownerFlatApplication,
  manifestFlatEntityMaps,
  existingFlatEntityMaps,
}: {
  manifest: Pick<
    PageLayoutTabManifest,
    'universalIdentifier' | 'title' | 'conditionalAvailability'
  >;
  metadataName: ConditionalEvaluationMetadataName;
  pageLayoutUniversalIdentifier: string | undefined;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  manifestFlatEntityMaps: AllFlatEntityMaps;
  existingFlatEntityMaps: AllFlatEntityMaps;
}): ConditionalEvaluationNode | undefined => {
  if (!isString(conditionalAvailability)) {
    return conditionalAvailability;
  }

  const objectUniversalIdentifier = isDefined(pageLayoutUniversalIdentifier)
    ? (
        manifestFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier[
          pageLayoutUniversalIdentifier
        ] ??
        existingFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier[
          pageLayoutUniversalIdentifier
        ]
      )?.objectMetadataUniversalIdentifier
    : undefined;

  const parsing = parseConditionalEvaluationExpression({
    expression: conditionalAvailability,
    metadataName,
    fields: isDefined(objectUniversalIdentifier)
      ? listDatabaseEventTriggerManifestConditionFields({
          lookup: buildDatabaseEventTriggerManifestLookup({
            manifestFlatEntityMaps,
            existingFlatEntityMaps,
          }),
          objectUniversalIdentifier,
        })
      : [],
  });

  if (parsing.isValid) {
    return parsing.node ?? undefined;
  }

  const savedTree =
    existingFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)]
      .byUniversalIdentifier[universalIdentifier]?.conditionalAvailability;

  if (
    isDefined(savedTree) &&
    isSavedValidationRuleTreeRenamedFromManifest({
      manifestExpression: conditionalAvailability,
      savedTree,
      ownerFlatApplication,
      existingAllFlatEntityMaps: existingFlatEntityMaps,
    })
  ) {
    return savedTree;
  }

  throw new ApplicationException(
    `${metadataName} "${title}" has an invalid visibility rule: ${parsing.errorMessage}`,
    ApplicationExceptionCode.INVALID_INPUT,
  );
};
