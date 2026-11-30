import { type VIEW_METADATA_ENTITY_KEYS } from '@/metadata-store/constants/ViewMetadataEntityKeys';

export type ViewChildMetadataEntityKey = Exclude<
  (typeof VIEW_METADATA_ENTITY_KEYS)[number],
  'views'
>;
