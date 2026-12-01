import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { findPrivateParentUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/find-private-parent-universal-identifier.util';
import { getPrivatableParentRelations } from 'src/engine/core-modules/application/application-manifest/utils/get-privatable-parent-relations.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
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

export const removePrivateMetadataFromAllFlatEntityMaps = ({
  allFlatEntityMaps,
  privateUniversalIdentifiersByMetadataName,
}: {
  allFlatEntityMaps: AllFlatEntityMaps;
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
}): AllFlatEntityMaps =>
  Object.values(ALL_METADATA_NAME).reduce<AllFlatEntityMaps>(
    (filteredAllFlatEntityMaps, metadataName) => {
      const privateUniversalIdentifiers = isPrivatableMetadataName(metadataName)
        ? privateUniversalIdentifiersByMetadataName[metadataName]
        : new Set<string>();
      const privatableParentRelations = getPrivatableParentRelations({
        metadataName,
        privateUniversalIdentifiersByMetadataName,
      });

      if (
        privateUniversalIdentifiers.size === 0 &&
        privatableParentRelations.length === 0
      ) {
        return filteredAllFlatEntityMaps;
      }

      const flatEntityMapsKey = getMetadataFlatEntityMapsKey(metadataName);
      const flatEntityMaps = filteredAllFlatEntityMaps[flatEntityMapsKey];

      const universalIdentifiersToRemove = new Set(
        Object.values(flatEntityMaps.byUniversalIdentifier)
          .filter(isDefined)
          .filter(
            (flatEntity) =>
              privateUniversalIdentifiers.has(flatEntity.universalIdentifier) ||
              isDefined(
                findPrivateParentUniversalIdentifier({
                  flatEntity,
                  privatableParentRelations,
                  privateUniversalIdentifiersByMetadataName,
                }),
              ),
          )
          .map(({ universalIdentifier }) => universalIdentifier),
      );

      if (universalIdentifiersToRemove.size === 0) {
        return filteredAllFlatEntityMaps;
      }

      return {
        ...filteredAllFlatEntityMaps,
        [flatEntityMapsKey]: omitFlatEntities({
          flatEntityMaps,
          universalIdentifiers: universalIdentifiersToRemove,
        }),
      };
    },
    allFlatEntityMaps,
  );
