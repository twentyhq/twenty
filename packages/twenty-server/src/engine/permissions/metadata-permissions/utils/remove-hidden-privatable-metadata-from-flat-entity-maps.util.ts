import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type HiddenPrivatableUniversalIdentifiers } from 'src/engine/permissions/metadata-permissions/types/hidden-privatable-universal-identifiers.type';
import { findHiddenPrivatableReference } from 'src/engine/permissions/metadata-permissions/utils/find-hidden-privatable-reference.util';
import { getPrivatableReferences } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-references.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

type RemovableFlatEntityMaps = {
  byUniversalIdentifier: Partial<
    Record<string, Record<string, unknown> & { universalIdentifier: string }>
  >;
  universalIdentifierById: Partial<Record<string, string>>;
  universalIdentifiersByApplicationId: Partial<Record<string, string[]>>;
};

const omitFlatEntities = <TFlatEntityMaps extends RemovableFlatEntityMaps>({
  flatEntityMaps,
  universalIdentifiers,
}: {
  flatEntityMaps: TFlatEntityMaps;
  universalIdentifiers: Set<string>;
}): TFlatEntityMaps => ({
  ...flatEntityMaps,
  byUniversalIdentifier: Object.fromEntries(
    Object.entries(flatEntityMaps.byUniversalIdentifier).filter(
      ([universalIdentifier]) => !universalIdentifiers.has(universalIdentifier),
    ),
  ),
  universalIdentifierById: Object.fromEntries(
    Object.entries(flatEntityMaps.universalIdentifierById).filter(
      ([, universalIdentifier]) =>
        !isDefined(universalIdentifier) ||
        !universalIdentifiers.has(universalIdentifier),
    ),
  ),
  universalIdentifiersByApplicationId: Object.fromEntries(
    Object.entries(flatEntityMaps.universalIdentifiersByApplicationId).map(
      ([applicationId, applicationUniversalIdentifiers]) => [
        applicationId,
        applicationUniversalIdentifiers?.filter(
          (universalIdentifier) =>
            !universalIdentifiers.has(universalIdentifier),
        ),
      ],
    ),
  ),
});

export const removeHiddenPrivatableMetadataFromFlatEntityMaps = <
  TFlatEntityMaps extends Partial<AllFlatEntityMaps>,
>({
  flatEntityMaps,
  hiddenPrivatableUniversalIdentifiers,
}: {
  flatEntityMaps: TFlatEntityMaps;
  hiddenPrivatableUniversalIdentifiers: HiddenPrivatableUniversalIdentifiers;
}): TFlatEntityMaps =>
  Object.values(ALL_METADATA_NAME).reduce<TFlatEntityMaps>(
    (filteredFlatEntityMaps, metadataName) => {
      const flatEntityMapsKey = getMetadataFlatEntityMapsKey(metadataName);
      const metadataFlatEntityMaps: Partial<AllFlatEntityMaps>[typeof flatEntityMapsKey] =
        filteredFlatEntityMaps[flatEntityMapsKey];

      if (!isDefined(metadataFlatEntityMaps)) {
        return filteredFlatEntityMaps;
      }

      const hiddenUniversalIdentifiers = isPrivatableMetadataName(metadataName)
        ? hiddenPrivatableUniversalIdentifiers[metadataName]
        : new Set<string>();
      const privatableReferences = getPrivatableReferences(metadataName).filter(
        (reference) =>
          hiddenPrivatableUniversalIdentifiers[reference.metadataName].size > 0,
      );

      if (
        hiddenUniversalIdentifiers.size === 0 &&
        privatableReferences.length === 0
      ) {
        return filteredFlatEntityMaps;
      }

      const universalIdentifiersToRemove = new Set(
        Object.values(metadataFlatEntityMaps.byUniversalIdentifier)
          .filter(isDefined)
          .filter(
            (flatEntity) =>
              hiddenUniversalIdentifiers.has(flatEntity.universalIdentifier) ||
              isDefined(
                findHiddenPrivatableReference({
                  flatEntity,
                  privatableReferences,
                  hiddenPrivatableUniversalIdentifiers,
                }),
              ),
          )
          .map(({ universalIdentifier }) => universalIdentifier),
      );

      if (universalIdentifiersToRemove.size === 0) {
        return filteredFlatEntityMaps;
      }

      return {
        ...filteredFlatEntityMaps,
        [flatEntityMapsKey]: omitFlatEntities({
          flatEntityMaps: metadataFlatEntityMaps,
          universalIdentifiers: universalIdentifiersToRemove,
        }),
      };
    },
    flatEntityMaps,
  );
