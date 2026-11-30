import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { isDefined } from 'twenty-shared/utils';

export const unloadMetadataRelation = ({
  relationLoading,
  relation,
  parentIdsToKeep,
}: {
  relationLoading: MetadataRelationLoading;
  relation: LazyLoadedMetadataRelation;
  parentIdsToKeep: Set<string>;
}): MetadataRelationLoading => {
  const parentIdsToUnload = Object.keys(relationLoading).filter(
    (parentId) =>
      !parentIdsToKeep.has(parentId) &&
      isDefined(relationLoading[parentId]?.[relation]),
  );

  if (parentIdsToUnload.length === 0) {
    return relationLoading;
  }

  const unloadedRelationLoading = { ...relationLoading };

  for (const parentId of parentIdsToUnload) {
    const { [relation]: _unloadedRelation, ...otherRelations } =
      unloadedRelationLoading[parentId] ?? {};

    if (Object.keys(otherRelations).length === 0) {
      delete unloadedRelationLoading[parentId];
    } else {
      unloadedRelationLoading[parentId] = otherRelations;
    }
  }

  return unloadedRelationLoading;
};
