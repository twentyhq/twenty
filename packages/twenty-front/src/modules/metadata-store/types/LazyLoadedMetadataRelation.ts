import { type LAZY_LOADED_METADATA_RELATION_NAMES } from '@/metadata-store/constants/LazyLoadedMetadataRelationNames';

export type LazyLoadedMetadataRelation =
  (typeof LAZY_LOADED_METADATA_RELATION_NAMES)[number];
