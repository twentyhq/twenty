import { useFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useFieldMetadataItemByIdOrThrow';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { useComputeRecordRelationFilterDisplayValue } from '@/views/hooks/useComputeRecordRelationFilterDisplayValue';
import { useGetRecordFilterValueLabel } from '@/views/hooks/useGetRecordFilterValueLabel';
import { useIcons } from 'twenty-ui/icon/provider';

type EditableRelationFilterChipProps = {
  recordFilter: RecordFilter;
  isEditorOpen: boolean;
  onClick: () => void;
  onRemove: () => void;
};

export const EditableRelationFilterChip = ({
  recordFilter,
  isEditorOpen,
  onClick,
  onRemove,
}: EditableRelationFilterChipProps) => {
  const { getIcon } = useIcons();

  const { fieldMetadataItem } = useFieldMetadataItemByIdOrThrow(
    recordFilter.fieldMetadataId,
  );

  const FieldMetadataItemIcon = getIcon(fieldMetadataItem.icon);

  const { displayValue } = useComputeRecordRelationFilterDisplayValue({
    recordFilter,
  });

  const { getRecordFilterValueLabel } = useGetRecordFilterValueLabel();

  return (
    <RecordFilterChip
      fieldLabel={recordFilter.label}
      operand={recordFilter.operand}
      valueLabel={getRecordFilterValueLabel({
        ...recordFilter,
        displayValue,
      })}
      Icon={FieldMetadataItemIcon}
      isEditorOpen={isEditorOpen}
      onClick={onClick}
      onRemove={onRemove}
    />
  );
};
