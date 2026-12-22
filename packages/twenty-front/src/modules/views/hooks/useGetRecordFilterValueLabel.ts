import { useGetRecordFilterDisplayValue } from '@/object-record/record-filter/hooks/useGetRecordFilterDisplayValue';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';
import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';

export const useGetRecordFilterValueLabel = () => {
  const { getRecordFilterDisplayValue } = useGetRecordFilterDisplayValue();

  const getRecordFilterValueLabel = (recordFilter: RecordFilter) =>
    isRecordFilterOperandExpectingValue(recordFilter.operand) &&
    !isRecordFilterConsideredEmpty(recordFilter)
      ? getRecordFilterDisplayValue(recordFilter)
      : '';

  return { getRecordFilterValueLabel };
};
