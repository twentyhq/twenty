import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getRecordFieldLookupTarget } from '@/object-record/record-column-lookup/utils/getRecordFieldLookupTarget';
import { type RecordField } from '@/object-record/record-field/types/RecordField';

// For loading lookup columns; rendering a column reads useRecordFieldColumnKind
export const useGetRecordFieldLookupTarget = () => {
  const { objectMetadataItems } = useObjectMetadataItems();

  return ({
    recordField,
    fieldMetadataItem,
  }: {
    recordField: Pick<RecordField, 'relationTargetFieldMetadataId'>;
    fieldMetadataItem: FieldMetadataItem;
  }) =>
    getRecordFieldLookupTarget({
      recordField,
      fieldMetadataItem,
      objectMetadataItems,
    });
};
