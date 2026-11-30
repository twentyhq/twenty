import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export type SettingsTabObject = Pick<
  EnrichedObjectMetadataItem,
  'nameSingular' | 'isRemote'
>;
