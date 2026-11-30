import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';

export type MetadataRelationLoading = Partial<
  Record<string, Partial<Record<LazyLoadedMetadataRelation, boolean>>>
>;
