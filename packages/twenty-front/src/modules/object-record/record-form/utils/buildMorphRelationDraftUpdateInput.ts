import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { buildMorphRelationUpdateInput } from '@/object-record/record-field/ui/meta-types/input/utils/buildMorphRelationUpdateInput';
import { isMorphRelationDraftValue } from '@/object-record/record-form/utils/isMorphRelationDraftValue';
import { isDefined } from 'twenty-shared/utils';

export const buildMorphRelationDraftUpdateInput = ({
  fieldMetadataItem,
  draftValue,
  objectMetadataItems,
}: {
  fieldMetadataItem: FieldMetadataItem;
  draftValue: unknown;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): Record<string, string | null> | undefined => {
  const morphRelationType = fieldMetadataItem.morphRelations?.[0]?.type;

  if (!isDefined(morphRelationType)) {
    return undefined;
  }

  const { updateInput } = buildMorphRelationUpdateInput({
    morphRelations: fieldMetadataItem.morphRelations ?? [],
    fieldName: fieldMetadataItem.name,
    relationType: morphRelationType,
    objectMetadataItems,
    ...(isMorphRelationDraftValue(draftValue)
      ? {
          targetRecordId: draftValue.id,
          targetObjectMetadataId: draftValue.targetObjectMetadataId,
        }
      : {}),
  });

  return updateInput;
};
