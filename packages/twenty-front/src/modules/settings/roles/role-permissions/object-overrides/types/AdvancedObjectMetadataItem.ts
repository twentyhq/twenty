import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export type AdvancedObjectMetadataItem = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'universalIdentifier' | 'fields'
>;
