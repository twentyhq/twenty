import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { deleteFlatEntityFromFlatEntityAndRelatedEntityMapsThroughMutationOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/delete-flat-entity-from-flat-entity-and-related-entity-maps-through-mutation-or-throw.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export type OptimisticallyApplyDeleteActionOnAllFlatEntityMapsArgs = {
  flatAction: AllFlatWorkspaceMigrationAction<'delete'>;
  allFlatEntityMaps: AllFlatEntityMaps;
};

export const optimisticallyApplyDeleteActionOnAllFlatEntityMaps = ({
  flatAction,
  allFlatEntityMaps,
}: OptimisticallyApplyDeleteActionOnAllFlatEntityMapsArgs): AllFlatEntityMaps => {
  const flatEntityToDelete = findFlatEntityByIdInFlatEntityMapsOrThrow<
    MetadataFlatEntity<typeof flatAction.metadataName>
  >({
    flatEntityId: flatAction.entityId,
    flatEntityMaps:
      allFlatEntityMaps[getMetadataFlatEntityMapsKey(flatAction.metadataName)],
  });

  deleteFlatEntityFromFlatEntityAndRelatedEntityMapsThroughMutationOrThrow({
    flatEntity: flatEntityToDelete,
    flatEntityAndRelatedMapsToMutate: allFlatEntityMaps,
    metadataName: flatAction.metadataName,
  });

  return allFlatEntityMaps;
};
