import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export const LAZY_LOADED_METADATA_PARENT_KEYS = [
  'objectMetadataItems',
  'views',
] as const satisfies MetadataEntityKey[];
