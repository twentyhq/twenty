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
  const parentIdsToUnload = new Set(
    Object.keys(relationLoading).filter(
      (parentId) =>
        !parentIdsToKeep.has(parentId) &&
        isDefined(relationLoading[parentId]?.[relation]),
    ),
  );

  if (parentIdsToUnload.size === 0) {
    return relationLoading;
  }

  const unloadedRelationLoading: MetadataRelationLoading = {};

  for (const [parentId, parentRelationLoading] of Object.entries(
    relationLoading,
  )) {
    if (!parentIdsToUnload.has(parentId)) {
      unloadedRelationLoading[parentId] = parentRelationLoading;
      continue;
    }

    const { [relation]: _unloadedRelation, ...otherRelations } =
      parentRelationLoading ?? {};

    if (Object.keys(otherRelations).length > 0) {
      unloadedRelationLoading[parentId] = otherRelations;
    }
  }

  return unloadedRelationLoading;
};
