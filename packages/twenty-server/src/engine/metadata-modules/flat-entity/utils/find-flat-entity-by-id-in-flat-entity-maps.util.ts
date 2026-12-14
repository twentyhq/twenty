import { isDefined } from 'twenty-shared/utils';

import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FindFlatEntityByIdInFlatEntityMapsOrThrowArgs } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';

export const findFlatEntityByIdInFlatEntityMaps = <
  T extends SyncableFlatEntity,
>({
  flatEntityMaps,
  flatEntityId,
}: FindFlatEntityByIdInFlatEntityMapsOrThrowArgs<T>): T | undefined => {
  // Callers pass ids read from lookup records, which can be undefined at runtime.
  if (!isDefined(flatEntityId)) {
    return undefined;
  }

  const universalIdentifier =
    flatEntityMaps.universalIdentifierById[flatEntityId] ??
    flatEntityMaps.universalIdentifierById[flatEntityId.toLowerCase()];

  if (!isDefined(universalIdentifier)) {
    return undefined;
  }

  return flatEntityMaps.byUniversalIdentifier[universalIdentifier] ?? undefined;
};
