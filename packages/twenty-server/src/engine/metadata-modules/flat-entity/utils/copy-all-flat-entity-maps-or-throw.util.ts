import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';

// Entities stay shared with the source: the migration builder replaces them instead of mutating them.
const copyFlatEntityMaps = <TFlatEntity extends SyncableFlatEntity>(
  flatEntityMaps: FlatEntityMaps<TFlatEntity>,
): FlatEntityMaps<TFlatEntity> => ({
  ...flatEntityMaps,
  byUniversalIdentifier: { ...flatEntityMaps.byUniversalIdentifier },
  universalIdentifierById: { ...flatEntityMaps.universalIdentifierById },
  universalIdentifiersByApplicationId: Object.fromEntries(
    Object.entries(flatEntityMaps.universalIdentifiersByApplicationId).map(
      ([applicationId, universalIdentifiers]) => [
        applicationId,
        [...(universalIdentifiers ?? [])],
      ],
    ),
  ),
});

export const copyAllFlatEntityMapsOrThrow = ({
  metadataNames,
  fromAllFlatEntityMaps,
}: {
  metadataNames: AllMetadataName[];
  fromAllFlatEntityMaps: Partial<AllFlatEntityMaps>;
}): Partial<AllFlatEntityMaps> => {
  const copiedAllFlatEntityMaps: Partial<AllFlatEntityMaps> = {};

  for (const metadataName of metadataNames) {
    const flatEntityMapsKey = getMetadataFlatEntityMapsKey(metadataName);
    const fromFlatEntityMaps = fromAllFlatEntityMaps[flatEntityMapsKey];

    if (!isDefined(fromFlatEntityMaps)) {
      throw new FlatEntityMapsException(
        `Missing flat entity maps for metadata "${metadataName}" while copying all flat entity maps`,
        FlatEntityMapsExceptionCode.INTERNAL_SERVER_ERROR,
      );
    }

    // @ts-expect-error Metadata flat entity maps cache key and metadataName colliding
    copiedAllFlatEntityMaps[flatEntityMapsKey] =
      copyFlatEntityMaps<MetadataFlatEntity<typeof metadataName>>(
        fromFlatEntityMaps,
      );
  }

  return copiedAllFlatEntityMaps;
};
