import { type LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';

export type LazyLoadedMetadataParentKey =
  (typeof LAZY_LOADED_METADATA_RELATIONS)[LazyLoadedMetadataRelation]['parentMetadataEntityKey'];
