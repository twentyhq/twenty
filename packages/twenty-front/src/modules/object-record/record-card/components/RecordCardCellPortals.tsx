import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useRecordCardVisibleRecordFields } from '@/object-record/record-card/hooks/useRecordCardVisibleRecordFields';
import { RecordFieldListCellPortals } from '@/object-record/record-field-list/anchored-portal/components/RecordFieldListCellPortals';

type RecordCardCellPortalsProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordId: string;
  instanceIdPrefix: string;
  isReadOnly?: boolean;
};

export const RecordCardCellPortals = ({
  objectMetadataItem,
  recordId,
  instanceIdPrefix,
  isReadOnly,
}: RecordCardCellPortalsProps) => {
  const recordFields = useRecordCardVisibleRecordFields();

  return (
    <RecordFieldListCellPortals
      objectMetadataItem={objectMetadataItem}
      recordId={recordId}
      instanceIdPrefix={instanceIdPrefix}
      fieldMetadataItems={recordFields.map((recordField) =>
        objectMetadataItem.fields.find(
          ({ id }) => id === recordField.fieldMetadataItemId,
        ),
      )}
      shouldRemoveFocusOnClose={false}
      isReadOnly={isReadOnly}
    />
  );
};
