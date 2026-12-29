import {
  type ComponentProps,
  type FocusEventHandler,
  type ReactNode,
  type Ref,
} from 'react';
import { useFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useFieldMetadataItemByIdOrThrow';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { getRecordFilterChipFieldLabel } from '@/views/editable-chip/utils/getRecordFilterChipFieldLabel';
import { useGetRecordFilterValueLabel } from '@/object-record/record-filter/hooks/useGetRecordFilterValueLabel';

import { useIcons } from 'twenty-ui/icon/provider';

type EditableFilterChipProps = {
  recordFilter: RecordFilter;
  onRemove: () => void;
  onSegmentClick?: ComponentProps<typeof RecordFilterChip>['onSegmentClick'];
  openedSegment?: ComponentProps<typeof RecordFilterChip>['openedSegment'];
  onBlur?: FocusEventHandler<HTMLDivElement>;
  clickOutsideId?: string;
  valueSegmentRef?: Ref<HTMLElement>;
  ref?: Ref<HTMLDivElement>;
  valueInput?: ReactNode;
};

export const EditableFilterChip = ({
  recordFilter,
  onRemove,
  onSegmentClick,
  openedSegment,
  onBlur,
  clickOutsideId,
  valueSegmentRef,
  ref,
  valueInput,
}: EditableFilterChipProps) => {
  const { getIcon } = useIcons();

  const { fieldMetadataItem } = useFieldMetadataItemByIdOrThrow(
    recordFilter.fieldMetadataId,
  );

  const { getRecordFilterValueLabel } = useGetRecordFilterValueLabel();

  const FieldMetadataItemIcon = getIcon(fieldMetadataItem.icon);

  const isOperandEditable =
    getRecordFilterOperands({
      filterType: recordFilter.type,
      subFieldName: recordFilter.subFieldName,
    }).length > 1;

  return (
    <RecordFilterChip
      fieldLabel={getRecordFilterChipFieldLabel({
        recordFilter,
        fieldType: fieldMetadataItem.type,
      })}
      operand={recordFilter.operand}
      valueLabel={getRecordFilterValueLabel(recordFilter)}
      Icon={FieldMetadataItemIcon}
      isOperandEditable={isOperandEditable}
      onRemove={onRemove}
      onSegmentClick={onSegmentClick}
      openedSegment={openedSegment}
      onBlur={onBlur}
      clickOutsideId={clickOutsideId}
      valueSegmentRef={valueSegmentRef}
      ref={ref}
      valueInput={valueInput}
    />
  );
};
