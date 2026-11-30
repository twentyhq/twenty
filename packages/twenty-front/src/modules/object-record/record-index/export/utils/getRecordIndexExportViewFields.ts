import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRecordFieldLookupTarget } from '@/object-record/record-column-lookup/utils/getRecordFieldLookupTarget';
import { isLookupTargetFieldReadable } from '@/object-record/record-column-lookup/utils/isLookupTargetFieldReadable';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { isCanonicalRecordField } from '@/object-record/record-field/utils/isCanonicalRecordField';
import { findById, isDefined } from 'twenty-shared/utils';
import { type ViewDraftFieldInput } from '~/generated-metadata/graphql';

export const getRecordIndexExportViewFields = ({
  recordFields,
  objectMetadataItem,
  objectMetadataItems,
  isLookupColumnsEnabled,
}: {
  recordFields: Pick<
    RecordField,
    | 'fieldMetadataItemId'
    | 'isCanonical'
    | 'relationTargetFieldMetadataId'
    | 'label'
  >[];
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  isLookupColumnsEnabled: boolean;
}): ViewDraftFieldInput[] =>
  recordFields.flatMap((recordField): ViewDraftFieldInput[] => {
    const fieldMetadataItem = objectMetadataItem.fields.find(
      findById(recordField.fieldMetadataItemId),
    );

    if (!isDefined(fieldMetadataItem)) {
      return [];
    }

    if (isCanonicalRecordField(recordField)) {
      return [
        { fieldMetadataId: fieldMetadataItem.id, label: recordField.label },
      ];
    }

    const lookupTarget = getRecordFieldLookupTarget({
      recordField,
      fieldMetadataItem,
      objectMetadataItems,
      isLookupColumnsEnabled,
    });

    // Scoped relation and summary columns cannot be exported yet
    if (
      !isDefined(lookupTarget) ||
      !isLookupTargetFieldReadable(lookupTarget)
    ) {
      return [];
    }

    return [
      {
        fieldMetadataId: fieldMetadataItem.id,
        relationTargetFieldMetadataId:
          lookupTarget.lookupTargetFieldMetadataItem.id,
        label: recordField.label,
      },
    ];
  });
