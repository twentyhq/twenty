import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { buildMorphRelationDraftUpdateInput } from '@/object-record/record-form/utils/buildMorphRelationDraftUpdateInput';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isUndefined } from '@sniptt/guards';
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
    const morphRelationUpdateInput =
      fieldMetadataItem?.type === FieldMetadataType.MORPH_RELATION
        ? buildMorphRelationDraftUpdateInput({
            fieldMetadataItem,
            draftValue: fieldValue,
            objectMetadataItems,
          })
        : undefined;

    if (!isDefined(morphRelationUpdateInput)) {
      updateManyRecordsInput[fieldName] = fieldValue;
      continue;
    }

    if (isUndefined(fieldValue)) {
      continue;
    }

    Object.assign(updateManyRecordsInput, morphRelationUpdateInput);
  }

  return updateManyRecordsInput;
};
