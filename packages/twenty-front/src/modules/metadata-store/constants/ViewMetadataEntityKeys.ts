import { VIEW_CHILD_METADATA_ENTITY_KEYS } from '@/metadata-store/constants/ViewChildMetadataEntityKeys';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export const VIEW_METADATA_ENTITY_KEYS = [
  'views',
  ...VIEW_CHILD_METADATA_ENTITY_KEYS,
] as const satisfies MetadataEntityKey[];
