import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';

export const unloadMetadataRelations = ({
  relationLoading,
  relations,
}: {
  relationLoading: MetadataRelationLoading;
  relations: readonly MetadataEntityKey[];
}): MetadataRelationLoading => {
  const relationsToUnload = new Set<string>(relations);

  const hasRelationToUnload = Object.values(relationLoading).some(
    (loadedRelations) =>
      Object.keys(loadedRelations ?? {}).some((relation) =>
        relationsToUnload.has(relation),
      ),
  );

  if (!hasRelationToUnload) {
    return relationLoading;
  }

  const unloadedRelationLoading: MetadataRelationLoading = {};

  for (const [id, loadedRelations] of Object.entries(relationLoading)) {
    const remainingRelations = Object.fromEntries(
      Object.entries(loadedRelations ?? {}).filter(
        ([relation]) => !relationsToUnload.has(relation),
      ),
    );

    if (Object.keys(remainingRelations).length > 0) {
      unloadedRelationLoading[id] = remainingRelations;
    }
  }

  return unloadedRelationLoading;
};
