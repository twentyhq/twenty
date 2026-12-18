import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const getObjectSettingsFormAiContext = ({
  objectMetadataItems,
}: {
  objectMetadataItems: EnrichedObjectMetadataItem[];
}) => ({
  existingObjects: objectMetadataItems.map(
    ({ nameSingular, namePlural, labelSingular, labelPlural, color }) => ({
      nameSingular,
      namePlural,
      labelSingular,
      labelPlural,
      color,
    }),
  ),
});
