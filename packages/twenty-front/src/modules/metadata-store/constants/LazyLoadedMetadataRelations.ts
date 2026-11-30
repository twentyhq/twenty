import { VIEW_CHILD_METADATA_ENTITY_KEYS } from '@/metadata-store/constants/ViewChildMetadataEntityKeys';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type LazyLoadedMetadataParentKey } from '@/metadata-store/types/LazyLoadedMetadataParentKey';

export const LAZY_LOADED_METADATA_RELATIONS = {
  objectMetadataItems: ['views'],
  views: VIEW_CHILD_METADATA_ENTITY_KEYS,
} as const satisfies Record<
  LazyLoadedMetadataParentKey,
  readonly MetadataEntityKey[]
>;
