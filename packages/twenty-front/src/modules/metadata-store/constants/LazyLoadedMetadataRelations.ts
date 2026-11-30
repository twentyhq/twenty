import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type LazyLoadedMetadataParentKey } from '@/metadata-store/types/LazyLoadedMetadataParentKey';

export const LAZY_LOADED_METADATA_RELATIONS = {
  objectMetadataItems: ['views'],
} as const satisfies Record<
  LazyLoadedMetadataParentKey,
  readonly MetadataEntityKey[]
>;
