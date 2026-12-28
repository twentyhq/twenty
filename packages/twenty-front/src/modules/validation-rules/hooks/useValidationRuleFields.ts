import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { buildValidationRuleEditorFields } from '@/validation-rules/utils/buildValidationRuleEditorFields';
import { buildValidationRuleFieldDescriptors } from '@/validation-rules/utils/buildValidationRuleFieldDescriptors';
import { omitComputedOnReadFields } from '@/validation-rules/utils/omitComputedOnReadFields';

export const useValidationRuleFields = ({
  objectMetadataItem,
  shouldOfferComputedOnReadFields = false,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldOfferComputedOnReadFields?: boolean;
}) => {
  const { objectMetadataItems } = useObjectMetadataItems();

  const fields = buildValidationRuleFieldDescriptors({
    objectMetadataItem,
    objectMetadataItems,
  });

  if (shouldOfferComputedOnReadFields) {
    return {
      fields,
      editorFields: buildValidationRuleEditorFields({
        objectMetadataItem,
        objectMetadataItems,
      }),
    };
  }

  return {
    fields,
    editorFields: buildValidationRuleEditorFields({
      objectMetadataItem: omitComputedOnReadFields(objectMetadataItem),
      objectMetadataItems: objectMetadataItems.map(omitComputedOnReadFields),
    }),
  };
};
