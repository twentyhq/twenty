import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';

export const isMetadataRelationLoaded = ({
  relationLoading,
  relation,
  parentId,
}: {
  relationLoading: MetadataRelationLoading;
  relation: LazyLoadedMetadataRelation;
  parentId: string;
}) => relationLoading[parentId]?.[relation] ?? false;
