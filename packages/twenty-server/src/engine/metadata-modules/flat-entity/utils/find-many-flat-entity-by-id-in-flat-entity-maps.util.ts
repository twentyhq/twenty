import { isDefined } from 'twenty-shared/utils';

import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FindFlatEntityByIdInFlatEntityMapsOrThrowArgs } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';

export type FindManyFlatEntityByIdInFlatEntityMapsArgs<
  T extends SyncableFlatEntity,
> = {
  flatEntityMaps: FindFlatEntityByIdInFlatEntityMapsOrThrowArgs<T>['flatEntityMaps'];
  flatEntityIds: string[];
};

export const findManyFlatEntityByIdInFlatEntityMaps = <
  T extends SyncableFlatEntity,
>({
  flatEntityMaps,
  flatEntityIds,
}: FindManyFlatEntityByIdInFlatEntityMapsArgs<T>): T[] => {
  return flatEntityIds
    .map((flatEntityId) =>
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId,
        flatEntityMaps,
      }),
    )
    .filter(isDefined);
};
