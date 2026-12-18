import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';

export type ValidationRuleForm = {
  values: ValidationRuleFormValues;
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields'
  >;
};
