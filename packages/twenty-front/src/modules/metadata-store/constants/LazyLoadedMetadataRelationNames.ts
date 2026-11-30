import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export const LAZY_LOADED_METADATA_RELATION_NAMES = [
  'views',
] as const satisfies MetadataEntityKey[];
