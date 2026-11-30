import { type LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { type LazyLoadedMetadataParentKey } from '@/metadata-store/types/LazyLoadedMetadataParentKey';

export type LazyLoadedMetadataRelation<
  TParentKey extends LazyLoadedMetadataParentKey,
> = (typeof LAZY_LOADED_METADATA_RELATIONS)[TParentKey][number];
