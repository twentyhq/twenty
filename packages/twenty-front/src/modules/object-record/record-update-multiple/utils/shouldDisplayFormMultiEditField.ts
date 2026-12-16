import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isConfiguredJunctionRelationField } from '@/object-record/record-field/ui/utils/junction/isConfiguredJunctionRelationField';
import { shouldDisplayFormField } from '@/workflow/workflow-steps/workflow-actions/utils/shouldDisplayFormField';

export const shouldDisplayFormMultiEditField = (
  fieldMetadataItem: FieldMetadataItem,
) =>
  shouldDisplayFormField({ fieldMetadataItem, actionType: 'UPDATE_RECORD' }) &&
  !fieldMetadataItem.isUnique &&
  !isConfiguredJunctionRelationField(fieldMetadataItem);
