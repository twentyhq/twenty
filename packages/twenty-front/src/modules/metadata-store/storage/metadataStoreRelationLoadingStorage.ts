import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { createIndexedDbBackedJotaiStorage } from '@/ui/utilities/state/jotai/utils/createIndexedDbBackedJotaiStorage';

export const {
  storage: metadataStoreRelationLoadingStorage,
  hydrate: hydrateMetadataStoreRelationLoading,
  clear: clearMetadataStoreRelationLoadingStorage,
} = createIndexedDbBackedJotaiStorage<MetadataRelationLoading>(
  'metadata-store-relation-loading',
);
