import { useFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useFieldMetadataItemByIdOrThrow';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { useComputeRecordRelationFilterChipLabels } from '@/views/hooks/useComputeRecordRelationFilterChipLabels';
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

  const { operandLabel, valueLabel } = useComputeRecordRelationFilterChipLabels(
    {
      recordFilter,
    },
  );

  return (
    <RecordFilterChip
      fieldLabel={fieldMetadataItem.label}
      operand={recordFilter.operand}
      operandLabel={operandLabel}
      valueLabel={valueLabel}
      Icon={FieldMetadataItemIcon}
      isEditorOpen={isEditorOpen}
      onClick={onClick}
      onRemove={onRemove}
    />
  );
};
