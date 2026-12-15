import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getTargetObjectMetadataIdsFromField } from '@/object-record/record-field/ui/utils/junction/getTargetObjectMetadataIdsFromField';

export const getRelationFilterTargetObjectMetadataItems = ({
  fieldMetadataItem,
  objectMetadataItems,
}: {
  fieldMetadataItem: Pick<FieldMetadataItem, 'relation' | 'morphRelations'>;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): EnrichedObjectMetadataItem[] => {
  const targetObjectMetadataIds =
    getTargetObjectMetadataIdsFromField(fieldMetadataItem);

  return objectMetadataItems.filter((objectMetadataItem) =>
    targetObjectMetadataIds.includes(objectMetadataItem.id),
  );
};
