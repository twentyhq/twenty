import { isDefined } from 'twenty-shared/utils';

import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';

type DeleteFlatEntityFromFlatEntityMapsIdIndexesThroughMutationArgs = {
  flatEntity: Pick<SyncableFlatEntity, 'id' | 'universalIdentifier'> &
    Partial<Pick<SyncableFlatEntity, 'applicationId'>>;
  flatEntityMapsToMutate: Pick<
    FlatEntityMaps<SyncableFlatEntity>,
    'universalIdentifierById' | 'universalIdentifiersByApplicationId'
  >;
};

export const deleteFlatEntityFromFlatEntityMapsIdIndexesThroughMutation = ({
  flatEntity,
  flatEntityMapsToMutate,
}: DeleteFlatEntityFromFlatEntityMapsIdIndexesThroughMutationArgs): void => {
  delete flatEntityMapsToMutate.universalIdentifierById[flatEntity.id];

  if (!isDefined(flatEntity.applicationId)) {
    return;
  }

  const universalIdentifiers =
    flatEntityMapsToMutate.universalIdentifiersByApplicationId[
      flatEntity.applicationId
    ];

  if (!isDefined(universalIdentifiers)) {
    return;
  }

  const index = universalIdentifiers.indexOf(flatEntity.universalIdentifier);

  if (index !== -1) {
    universalIdentifiers.splice(index, 1);
  }

  if (universalIdentifiers.length === 0) {
    delete flatEntityMapsToMutate.universalIdentifiersByApplicationId[
      flatEntity.applicationId
    ];
  }
};
