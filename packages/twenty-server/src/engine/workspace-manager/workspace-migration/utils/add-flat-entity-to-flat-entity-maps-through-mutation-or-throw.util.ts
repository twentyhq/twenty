import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsIdIndexesThroughMutation } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-id-indexes-through-mutation.util';

type AddFlatEntityToFlatEntityMapsThroughMutationOrThrowArgs<
  T extends SyncableFlatEntity,
> = {
  flatEntity: T;
  flatEntityMapsToMutate: FlatEntityMaps<T>;
};

export const addFlatEntityToFlatEntityMapsThroughMutationOrThrow = <
  T extends SyncableFlatEntity,
>({
  flatEntity,
  flatEntityMapsToMutate,
}: AddFlatEntityToFlatEntityMapsThroughMutationOrThrowArgs<T>): void => {
  if (
    isDefined(
      flatEntityMapsToMutate.byUniversalIdentifier[
        flatEntity.universalIdentifier
      ],
    )
  ) {
    throw new FlatEntityMapsException(
      `addFlatEntityToFlatEntityMapsThroughMutationOrThrow: flat entity to add already exists (universalIdentifier: ${flatEntity.universalIdentifier})`,
      FlatEntityMapsExceptionCode.ENTITY_ALREADY_EXISTS,
      {
        context: {
          universalIdentifier: flatEntity.universalIdentifier,
          id: flatEntity.id,
          applicationId: flatEntity.applicationId,
          operation: 'add',
        },
      },
    );
  }

  flatEntityMapsToMutate.byUniversalIdentifier[flatEntity.universalIdentifier] =
    flatEntity;

  addFlatEntityToFlatEntityMapsIdIndexesThroughMutation({
    flatEntity,
    flatEntityMapsToMutate,
  });
};
