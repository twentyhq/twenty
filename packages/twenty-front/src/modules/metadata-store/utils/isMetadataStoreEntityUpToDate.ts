import { type MetadataStoreItem } from '@/metadata-store/states/metadataStoreState';

export const isMetadataStoreEntityUpToDate = (
  metadataStoreItem: MetadataStoreItem,
) => metadataStoreItem.status === 'up-to-date';
