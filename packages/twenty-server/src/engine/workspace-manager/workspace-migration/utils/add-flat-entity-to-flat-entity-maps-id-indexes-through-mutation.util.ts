import { isDefined } from 'twenty-shared/utils';

import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';

type AddFlatEntityToFlatEntityMapsIdIndexesThroughMutationArgs = {
  flatEntity: Pick<
    SyncableFlatEntity,
    'id' | 'universalIdentifier' | 'applicationId'
  >;
  flatEntityMapsToMutate: Pick<
    FlatEntityMaps<SyncableFlatEntity>,
    'universalIdentifierById' | 'universalIdentifiersByApplicationId'
  >;
};

export const addFlatEntityToFlatEntityMapsIdIndexesThroughMutation = ({
  flatEntity,
  flatEntityMapsToMutate,
}: AddFlatEntityToFlatEntityMapsIdIndexesThroughMutationArgs): void => {
  flatEntityMapsToMutate.universalIdentifierById[flatEntity.id] =
    flatEntity.universalIdentifier;

  if (!isDefined(flatEntity.applicationId)) {
    return;
  }

  const existingUniversalIdentifiers =
    flatEntityMapsToMutate.universalIdentifiersByApplicationId[
      flatEntity.applicationId
    ];

  if (isDefined(existingUniversalIdentifiers)) {
    existingUniversalIdentifiers.push(flatEntity.universalIdentifier);
  } else {
    flatEntityMapsToMutate.universalIdentifiersByApplicationId[
      flatEntity.applicationId
    ] = [flatEntity.universalIdentifier];
  }
};
