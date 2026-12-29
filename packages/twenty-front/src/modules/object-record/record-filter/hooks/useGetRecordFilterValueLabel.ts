import { useGetRecordFilterDisplayValue } from '@/object-record/record-filter/hooks/useGetRecordFilterDisplayValue';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { hasRecordFilterValueToDisplay } from '@/object-record/record-filter/utils/hasRecordFilterValueToDisplay';

export const useGetRecordFilterValueLabel = () => {
  const { getRecordFilterDisplayValue } = useGetRecordFilterDisplayValue();

  const getRecordFilterValueLabel = (recordFilter: RecordFilter) =>
    hasRecordFilterValueToDisplay(recordFilter)
      ? getRecordFilterDisplayValue(recordFilter)
      : '';

  return { getRecordFilterValueLabel };
};
