import { VIEW_METADATA_ENTITY_KEYS } from '@/metadata-store/constants/ViewMetadataEntityKeys';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { type LazyLoadedMetadataRelationDefinition } from '@/metadata-store/types/LazyLoadedMetadataRelationDefinition';

export const LAZY_LOADED_METADATA_RELATIONS = {
  views: {
    parentMetadataEntityKey: 'objectMetadataItems',
    metadataEntityKeys: VIEW_METADATA_ENTITY_KEYS,
  },
} as const satisfies Record<
  LazyLoadedMetadataRelation,
  LazyLoadedMetadataRelationDefinition
>;
