import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export const VIEW_CHILD_METADATA_ENTITY_KEYS = [
  'viewFields',
  'viewFilters',
  'viewSorts',
  'viewGroups',
  'viewFilterGroups',
  'viewFieldGroups',
] as const satisfies MetadataEntityKey[];
