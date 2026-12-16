import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';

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

  return objectMetadataItems
    .find(
      (objectMetadataItem) =>
        objectMetadataItem.id ===
        fieldMetadataItem.relation.targetObjectMetadata.id,
    )
    ?.fields.find(
      (relationTargetFieldMetadataItem) =>
        relationTargetFieldMetadataItem.name === relationTargetFieldName,
    );
};
