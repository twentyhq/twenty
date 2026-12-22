import { getOperandSegmentLabel } from '@/object-record/object-filter-dropdown/utils/getOperandSegmentLabel';
import { useGetRecordFilterDisplayValue } from '@/object-record/record-filter/hooks/useGetRecordFilterDisplayValue';
import { useOperandTimeZoneAbbreviation } from '@/object-record/record-filter/hooks/useOperandTimeZoneAbbreviation';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';
import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';

export const useGetRecordFilterChipLabels = () => {
  const { getRecordFilterDisplayValue } = useGetRecordFilterDisplayValue();
  const timeZoneAbbreviation = useOperandTimeZoneAbbreviation();

  const getRecordFilterChipLabels = ({
    recordFilter,
  }: {
    recordFilter: RecordFilter;
  }) => {
    const operandLabel = getOperandSegmentLabel({
      operand: recordFilter.operand,
      timeZoneAbbreviation,
    });

    if (
      !isRecordFilterOperandExpectingValue(recordFilter.operand) ||
      isRecordFilterConsideredEmpty(recordFilter)
    ) {
      return { operandLabel, valueLabel: '' };
    }

    return {
      operandLabel,
      valueLabel: getRecordFilterDisplayValue(recordFilter),
    };
  };

  return { getRecordFilterChipLabels };
};
