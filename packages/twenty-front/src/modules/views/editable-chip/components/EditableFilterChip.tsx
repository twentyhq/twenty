import {
  type ComponentProps,
  type FocusEventHandler,
  type ReactNode,
  type Ref,
} from 'react';
import { useFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useFieldMetadataItemByIdOrThrow';
import { getCompositeSubFieldLabel } from '@/object-record/object-filter-dropdown/utils/getCompositeSubFieldLabel';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { getDefaultSubFieldNameForCompositeFilterableFieldType } from '@/object-record/record-filter/utils/getDefaultSubFieldNameForCompositeFilterableFieldType';
import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isValidSubFieldName } from '@/settings/data-model/utils/isValidSubFieldName';
import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { useGetRecordFilterChipLabels } from '@/views/hooks/useGetRecordFilterChipLabels';

import { isNonEmptyString } from '@sniptt/guards';
import { useIcons } from 'twenty-ui/icon/provider';
import { FieldMetadataType } from '~/generated-metadata/graphql';

type EditableFilterChipProps = {
  recordFilter: RecordFilter;
  onRemove: () => void;
  onSegmentClick?: ComponentProps<typeof RecordFilterChip>['onSegmentClick'];
  openedSegment?: ComponentProps<typeof RecordFilterChip>['openedSegment'];
  onBlur?: FocusEventHandler<HTMLDivElement>;
  clickOutsideId?: string;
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
  ref,
  valueInput,
}: EditableFilterChipProps) => {
  const { getIcon } = useIcons();

  const { fieldMetadataItem } = useFieldMetadataItemByIdOrThrow(
    recordFilter.fieldMetadataId,
  );

  const { getRecordFilterChipLabels } = useGetRecordFilterChipLabels();

  const FieldMetadataItemIcon = getIcon(fieldMetadataItem.icon);

  const recordFilterSubFieldName = recordFilter.subFieldName;

  const subFieldLabel =
    isCompositeFieldType(fieldMetadataItem.type) &&
    fieldMetadataItem.type !== FieldMetadataType.ACTOR &&
    isNonEmptyString(recordFilterSubFieldName) &&
    recordFilterSubFieldName !==
      getDefaultSubFieldNameForCompositeFilterableFieldType(
        fieldMetadataItem.type,
      ) &&
    isValidSubFieldName(recordFilterSubFieldName)
      ? getCompositeSubFieldLabel(
          fieldMetadataItem.type,
          recordFilterSubFieldName,
        )
      : '';

  const fieldNameLabel = isNonEmptyString(subFieldLabel)
    ? `${recordFilter.label} / ${subFieldLabel}`
    : recordFilter.label;

  const { operandLabel, valueLabel } = getRecordFilterChipLabels({
    recordFilter,
  });

  const isOperandEditable =
    getRecordFilterOperands({
      filterType: recordFilter.type,
      subFieldName: recordFilter.subFieldName,
    }).length > 1;

  return (
    <RecordFilterChip
      fieldLabel={fieldNameLabel}
      operand={recordFilter.operand}
      operandLabel={operandLabel}
      valueLabel={valueLabel}
      Icon={FieldMetadataItemIcon}
      isOperandEditable={isOperandEditable}
      onRemove={onRemove}
      onSegmentClick={onSegmentClick}
      openedSegment={openedSegment}
      onBlur={onBlur}
      clickOutsideId={clickOutsideId}
      ref={ref}
      valueInput={valueInput}
    />
  );
};
