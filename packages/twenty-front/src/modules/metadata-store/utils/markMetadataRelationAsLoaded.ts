import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { isMetadataRelationLoaded } from '@/metadata-store/utils/isMetadataRelationLoaded';

export const markMetadataRelationAsLoaded = ({
  relationLoading,
  relation,
  parentIds,
}: {
  relationLoading: MetadataRelationLoading;
  relation: LazyLoadedMetadataRelation;
  parentIds: string[];
}): MetadataRelationLoading => {
  const parentIdsToMark = parentIds.filter(
    (parentId) =>
      !isMetadataRelationLoaded({ relationLoading, relation, parentId }),
  );

  if (parentIdsToMark.length === 0) {
    return relationLoading;
  }

  return {
    ...relationLoading,
    ...Object.fromEntries(
      parentIdsToMark.map((parentId) => [
        parentId,
        { ...relationLoading[parentId], [relation]: true },
      ]),
    ),
  };
};
