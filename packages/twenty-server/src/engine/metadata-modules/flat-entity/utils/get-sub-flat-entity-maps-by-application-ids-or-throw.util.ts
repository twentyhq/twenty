import { isDefined } from 'twenty-shared/utils';

import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntitiesByApplicationId } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entities-by-application-id.util';
import { getSubFlatEntityByIdsMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-flat-entity-by-ids-maps-or-throw.util';

export const getSubFlatEntityMapsByApplicationIdsOrThrow = <
  TFlatEntity extends SyncableFlatEntity,
>({
  applicationIds,
  flatEntityMaps,
  shouldIncludeFlatEntity,
}: {
  applicationIds: string[];
  flatEntityMaps: FlatEntityMaps<TFlatEntity>;
  shouldIncludeFlatEntity?: (flatEntity: TFlatEntity) => boolean;
}) => {
  const allFlatEntityIds = applicationIds.flatMap((applicationId) => {
    const entities = findFlatEntitiesByApplicationId({
      applicationId,
      flatEntityMaps,
    });

    const selectedEntities = isDefined(shouldIncludeFlatEntity)
      ? entities.filter(shouldIncludeFlatEntity)
      : entities;

    return selectedEntities.map((entity) => entity.id);
  });

  const uniqueFlatEntityIds = [...new Set(allFlatEntityIds)];

  return getSubFlatEntityByIdsMapsOrThrow({
    flatEntityIds: uniqueFlatEntityIds,
    flatEntityMaps,
  });
};
