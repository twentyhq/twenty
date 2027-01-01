import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';

export const findActiveFlatEntityById = <
  TFlatEntity extends SyncableFlatEntity & { isActive: boolean },
>({
  metadataName,
  flatEntityId,
  flatEntityMaps,
}: {
  metadataName: AllMetadataName;
  flatEntityId: string;
  flatEntityMaps: FlatEntityMaps<TFlatEntity>;
}): TFlatEntity | undefined => {
  const flatEntity = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId,
    flatEntityMaps,
  });

  return isDefined(flatEntity) &&
    isFlatEntityActive({ metadataName, flatEntity })
    ? flatEntity
    : undefined;
};
