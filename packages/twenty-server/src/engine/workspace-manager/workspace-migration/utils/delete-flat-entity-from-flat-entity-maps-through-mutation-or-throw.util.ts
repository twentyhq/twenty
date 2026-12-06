import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { deleteFlatEntityFromFlatEntityMapsIdIndexesThroughMutation } from 'src/engine/workspace-manager/workspace-migration/utils/delete-flat-entity-from-flat-entity-maps-id-indexes-through-mutation.util';

export type DeleteFlatEntityFromFlatEntityMapsThroughMutationOrThrowArgs<
  T extends SyncableFlatEntity,
> = {
  entityToDeleteId: string;
  flatEntityMapsToMutate: FlatEntityMaps<T>;
};

export const deleteFlatEntityFromFlatEntityMapsThroughMutationOrThrow = <
  T extends SyncableFlatEntity,
>({
  flatEntityMapsToMutate,
  entityToDeleteId,
}: DeleteFlatEntityFromFlatEntityMapsThroughMutationOrThrowArgs<T>): void => {
  const universalIdentifierToDelete =
    flatEntityMapsToMutate.universalIdentifierById[entityToDeleteId];

  if (!isDefined(universalIdentifierToDelete)) {
    throw new FlatEntityMapsException(
      `deleteFlatEntityFromFlatEntityMapsThroughMutationOrThrow: entity to delete not found (entityToDeleteId: ${entityToDeleteId})`,
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      {
        context: {
          id: entityToDeleteId,
          operation: 'delete',
        },
      },
    );
  }

  const entityToDelete =
    flatEntityMapsToMutate.byUniversalIdentifier[universalIdentifierToDelete];

  delete flatEntityMapsToMutate.byUniversalIdentifier[
    universalIdentifierToDelete
  ];

  deleteFlatEntityFromFlatEntityMapsIdIndexesThroughMutation({
    flatEntity: {
      id: entityToDeleteId,
      universalIdentifier: universalIdentifierToDelete,
      applicationId: entityToDelete?.applicationId,
    },
    flatEntityMapsToMutate,
  });
};
