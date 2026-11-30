import { type LAZY_LOADED_METADATA_PARENT_KEYS } from '@/metadata-store/constants/LazyLoadedMetadataParentKeys';

export type LazyLoadedMetadataParentKey =
  (typeof LAZY_LOADED_METADATA_PARENT_KEYS)[number];
