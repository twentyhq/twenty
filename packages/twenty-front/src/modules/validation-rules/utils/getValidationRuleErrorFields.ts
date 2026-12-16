import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

export const getValidationRuleErrorFields = ({
  objectMetadataItem,
  errorFieldMetadataId,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  errorFieldMetadataId: string | null;
}): FieldMetadataItem[] =>
  objectMetadataItem.fields.filter(
    (field) =>
      !field.isSystem && (field.isActive || field.id === errorFieldMetadataId),
  );
