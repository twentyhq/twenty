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

// The build swaps entries in byUniversalIdentifier but never mutates an entity or
// writes the id indexes, so only that index is copied (for...in beats spread here)
const copyFlatEntityMaps = <TFlatEntity extends SyncableFlatEntity>(
  flatEntityMaps: FlatEntityMaps<TFlatEntity>,
): FlatEntityMaps<TFlatEntity> => {
  const byUniversalIdentifier: FlatEntityMaps<TFlatEntity>['byUniversalIdentifier'] =
    {};

  for (const universalIdentifier in flatEntityMaps.byUniversalIdentifier) {
    byUniversalIdentifier[universalIdentifier] =
      flatEntityMaps.byUniversalIdentifier[universalIdentifier];
  }

  return { ...flatEntityMaps, byUniversalIdentifier };
};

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
