import { type ComponentProps, type Ref } from 'react';
import { useFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useFieldMetadataItemByIdOrThrow';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { useComputeRecordRelationFilterDisplayValue } from '@/views/hooks/useComputeRecordRelationFilterDisplayValue';
import { useGetRecordFilterValueLabel } from '@/object-record/record-filter/hooks/useGetRecordFilterValueLabel';
import { useIcons } from 'twenty-ui/icon/provider';

type EditableRelationFilterChipProps = {
  recordFilter: RecordFilter;
  onRemove: () => void;
  onSegmentClick?: ComponentProps<typeof RecordFilterChip>['onSegmentClick'];
  openedSegment?: ComponentProps<typeof RecordFilterChip>['openedSegment'];
  clickOutsideId?: string;
  valueSegmentRef?: Ref<HTMLElement>;
  ref?: Ref<HTMLDivElement>;
};

export const EditableRelationFilterChip = ({
  recordFilter,
  onRemove,
  onSegmentClick,
  openedSegment,
  clickOutsideId,
  valueSegmentRef,
  ref,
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
      onRemove={onRemove}
      onSegmentClick={onSegmentClick}
      openedSegment={openedSegment}
      clickOutsideId={clickOutsideId}
      valueSegmentRef={valueSegmentRef}
      ref={ref}
    />
  );
};
