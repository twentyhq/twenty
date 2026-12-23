import { type AllMetadataName } from 'twenty-shared/metadata';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import {
  type ReusableFlatEntity,
  reuseRemovedFlatEntities,
} from 'src/engine/metadata-modules/overrides/utils/reuse-removed-flat-entities.util';

export const replaceFlatEntities = <
  TFlatEntity extends ReusableFlatEntity,
  TFlatEntityToCreate extends { universalIdentifier: string },
>({
  metadataName,
  flatEntitiesToRemove,
  flatEntitiesToCreate,
  flatEntityMaps,
  isSameElement,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  metadataName: AllMetadataName;
  flatEntitiesToRemove: TFlatEntity[];
  flatEntitiesToCreate: TFlatEntityToCreate[];
  flatEntityMaps: FlatEntityMaps<TFlatEntity>;
  isSameElement: (
    flatEntityToCreate: NoInfer<TFlatEntityToCreate>,
    removedFlatEntity: NoInfer<TFlatEntity>,
  ) => boolean;
  workspaceCustomApplicationUniversalIdentifier: string;
}): {
  flatEntityToCreate: TFlatEntityToCreate[];
  flatEntityToDelete: TFlatEntity[];
  flatEntityToUpdate: TFlatEntity[];
} => {
  const reused = reuseRemovedFlatEntities({
    metadataName,
    flatEntitiesToCreate,
    flatEntityMaps,
    removedUniversalIdentifiers: flatEntitiesToRemove.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
    isSameElement,
    workspaceCustomApplicationUniversalIdentifier,
  });

  const { toHardDelete, toDeactivate } = splitEntitiesByRemovalStrategy({
    metadataName,
    entitiesToRemove: flatEntitiesToRemove.filter(
      ({ universalIdentifier }) =>
        !reused.resultingUniversalIdentifiers.includes(universalIdentifier),
    ),
    workspaceCustomApplicationUniversalIdentifier,
    now: new Date().toISOString(),
  });

  return {
    flatEntityToCreate: reused.flatEntitiesToCreate,
    flatEntityToDelete: toHardDelete,
    flatEntityToUpdate: [...reused.flatEntitiesToReactivate, ...toDeactivate],
  };
};
