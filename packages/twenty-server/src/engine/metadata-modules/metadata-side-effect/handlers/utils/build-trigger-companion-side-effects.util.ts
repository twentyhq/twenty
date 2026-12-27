import { fromArrayToUniqueKeyRecord, isDefined } from 'twenty-shared/utils';

import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { compareTwoFlatEntity } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/compare-two-universal-flat-entity.util';

// Makes the trigger rows of one target equal to the triggers derived from it
export const buildTriggerCompanionSideEffects = ({
  derivedFlatTriggers,
  existingFlatTriggers,
}: {
  derivedFlatTriggers: UniversalFlatTrigger[];
  existingFlatTriggers: UniversalFlatTrigger[];
}): MetadataSideEffectResult => {
  const existingFlatTriggerByUniversalIdentifier = fromArrayToUniqueKeyRecord({
    array: existingFlatTriggers,
    uniqueKey: 'universalIdentifier',
  });
  const derivedUniversalIdentifiers = new Set(
    derivedFlatTriggers.map(({ universalIdentifier }) => universalIdentifier),
  );

  const flatTriggersToCreate = derivedFlatTriggers.filter(
    ({ universalIdentifier }) =>
      !isDefined(existingFlatTriggerByUniversalIdentifier[universalIdentifier]),
  );
  const flatTriggersToUpdate = derivedFlatTriggers.flatMap(
    (derivedFlatTrigger) => {
      const existingFlatTrigger =
        existingFlatTriggerByUniversalIdentifier[
          derivedFlatTrigger.universalIdentifier
        ];

      return isDefined(existingFlatTrigger) &&
        isDefined(
          compareTwoFlatEntity({
            fromUniversalFlatEntity: existingFlatTrigger,
            toUniversalFlatEntity: derivedFlatTrigger,
            metadataName: 'trigger',
          }),
        )
        ? [{ ...derivedFlatTrigger, createdAt: existingFlatTrigger.createdAt }]
        : [];
    },
  );
  const flatTriggersToDelete = existingFlatTriggers.filter(
    ({ universalIdentifier }) =>
      !derivedUniversalIdentifiers.has(universalIdentifier),
  );

  if (
    flatTriggersToCreate.length === 0 &&
    flatTriggersToUpdate.length === 0 &&
    flatTriggersToDelete.length === 0
  ) {
    return { status: 'noop' };
  }

  return {
    status: 'success',
    operations: {
      trigger: {
        flatEntityToCreate: fromArrayToUniqueKeyRecord({
          array: flatTriggersToCreate,
          uniqueKey: 'universalIdentifier',
        }),
        flatEntityToUpdate: fromArrayToUniqueKeyRecord({
          array: flatTriggersToUpdate,
          uniqueKey: 'universalIdentifier',
        }),
        flatEntityToDelete: fromArrayToUniqueKeyRecord({
          array: flatTriggersToDelete,
          uniqueKey: 'universalIdentifier',
        }),
      },
    },
  };
};
