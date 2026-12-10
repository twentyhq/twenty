import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

export type SettingsObjectDetailVisibilityObjectMetadataItem = Pick<
  EnrichedObjectMetadataItem,
  'nameSingular' | 'isRemote' | 'isSystem'
> & {
  fields: Pick<FieldMetadataItem, 'isSystem' | 'name' | 'type'>[];
};
