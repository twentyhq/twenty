import { isQueryTimeFormulaFieldMetadata } from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { buildValidationRuleEditorFields } from '@/validation-rules/utils/buildValidationRuleEditorFields';
import { buildValidationRuleFieldDescriptors } from '@/validation-rules/utils/buildValidationRuleFieldDescriptors';

export const useValidationRuleFields = ({
  objectMetadataItem,
  shouldOfferComputedOnReadFields = false,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldOfferComputedOnReadFields?: boolean;
}) => {
  const { objectMetadataItems } = useObjectMetadataItems();

  const withOfferedFieldsOnly = (
    object: EnrichedObjectMetadataItem,
  ): EnrichedObjectMetadataItem => ({
    ...object,
    fields: object.fields.filter(
      (fieldMetadataItem) =>
        shouldOfferComputedOnReadFields ||
        !isQueryTimeFormulaFieldMetadata(fieldMetadataItem),
    ),
  });

  return {
    fields: buildValidationRuleFieldDescriptors({
      objectMetadataItem,
      objectMetadataItems,
    }),
    editorFields: buildValidationRuleEditorFields({
      objectMetadataItem: withOfferedFieldsOnly(objectMetadataItem),
      objectMetadataItems: objectMetadataItems.map(withOfferedFieldsOnly),
    }),
  };
};
