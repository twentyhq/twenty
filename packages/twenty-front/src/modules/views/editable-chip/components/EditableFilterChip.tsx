import { useFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useFieldMetadataItemByIdOrThrow';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { getRecordFilterChipFieldLabel } from '@/views/editable-chip/utils/getRecordFilterChipFieldLabel';
import { useGetRecordFilterValueLabel } from '@/views/hooks/useGetRecordFilterValueLabel';

import { useIcons } from 'twenty-ui/icon/provider';

type EditableFilterChipProps = {
  recordFilter: RecordFilter;
  isEditorOpen: boolean;
  onClick: () => void;
  onRemove: () => void;
};

export const EditableFilterChip = ({
  recordFilter,
  isEditorOpen,
  onClick,
  onRemove,
}: EditableFilterChipProps) => {
  const { getIcon } = useIcons();

  const { fieldMetadataItem } = useFieldMetadataItemByIdOrThrow(
    recordFilter.fieldMetadataId,
  );

  const { getRecordFilterValueLabel } = useGetRecordFilterValueLabel();

  const FieldMetadataItemIcon = getIcon(fieldMetadataItem.icon);

  return (
    <RecordFilterChip
      fieldLabel={getRecordFilterChipFieldLabel({
        recordFilter,
        fieldType: fieldMetadataItem.type,
      })}
      operand={recordFilter.operand}
      valueLabel={getRecordFilterValueLabel(recordFilter)}
      Icon={FieldMetadataItemIcon}
      isEditorOpen={isEditorOpen}
      onClick={onClick}
      onRemove={onRemove}
    />
  );
};
