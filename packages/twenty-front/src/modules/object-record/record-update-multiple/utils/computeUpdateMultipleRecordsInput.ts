import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { buildMorphRelationUpdateInput } from '@/object-record/record-field/ui/meta-types/input/utils/buildMorphRelationUpdateInput';
import { isMorphRelationDraftValue } from '@/object-record/record-form/utils/isMorphRelationDraftValue';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const computeUpdateMultipleRecordsInput = ({
  fieldUpdates,
  fieldMetadataItems,
  objectMetadataItems,
}: {
  fieldUpdates: Partial<ObjectRecord>;
  fieldMetadataItems: FieldMetadataItem[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): Partial<ObjectRecord> => {
  const updateManyRecordsInput: Partial<ObjectRecord> = {};

  for (const [fieldName, fieldValue] of Object.entries(fieldUpdates)) {
    const fieldMetadataItem = fieldMetadataItems.find(
      (fieldMetadataItemToFind) => fieldMetadataItemToFind.name === fieldName,
    );
    const morphRelationType = fieldMetadataItem?.morphRelations?.[0]?.type;

    if (
      fieldMetadataItem?.type !== FieldMetadataType.MORPH_RELATION ||
      !isDefined(morphRelationType)
    ) {
      updateManyRecordsInput[fieldName] = fieldValue;
      continue;
    }

    if (fieldValue === undefined) {
      continue;
    }

    const { updateInput } = buildMorphRelationUpdateInput({
      morphRelations: fieldMetadataItem.morphRelations ?? [],
      fieldName,
      relationType: morphRelationType,
      objectMetadataItems,
      ...(isMorphRelationDraftValue(fieldValue)
        ? {
            targetRecordId: fieldValue.id,
            targetObjectMetadataId: fieldValue.targetObjectMetadataId,
          }
        : {}),
    });

    Object.assign(updateManyRecordsInput, updateInput);
  }

  return updateManyRecordsInput;
};
