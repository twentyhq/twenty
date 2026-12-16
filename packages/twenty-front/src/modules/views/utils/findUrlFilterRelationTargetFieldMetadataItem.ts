import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { findRelationTargetObjectMetadataItem } from '@/related-record-paths/utils/findRelationTargetObjectMetadataItem';

export const findUrlFilterRelationTargetFieldMetadataItem = ({
  fieldMetadataItem,
  relationTargetFieldName,
  objectMetadataItems,
}: {
  fieldMetadataItem: FieldMetadataItem;
  relationTargetFieldName: string;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): FieldMetadataItem | undefined => {
  if (!isManyToOneRelationField(fieldMetadataItem)) {
    return undefined;
  }

  return findRelationTargetObjectMetadataItem({
    fieldMetadataItem,
    objectMetadataItems,
  })?.fields.find(
    (relationTargetFieldMetadataItem) =>
      relationTargetFieldMetadataItem.name === relationTargetFieldName,
  );
};
