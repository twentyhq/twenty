import { isDefined } from 'twenty-shared/utils';

import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FindFlatEntityByIdInFlatEntityMapsOrThrowArgs } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';

export type FindFlatEntityByIdInFlatEntityMapsArgs<
  T extends SyncableFlatEntity,
> = Omit<FindFlatEntityByIdInFlatEntityMapsOrThrowArgs<T>, 'flatEntityId'> & {
  flatEntityId: string | undefined;
};

export const findFlatEntityByIdInFlatEntityMaps = <
  T extends SyncableFlatEntity,
>({
  flatEntityMaps,
  flatEntityId,
}: FindFlatEntityByIdInFlatEntityMapsArgs<T>): T | undefined => {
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
