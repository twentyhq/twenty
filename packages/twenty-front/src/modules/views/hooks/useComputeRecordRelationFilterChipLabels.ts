import { useComputeRecordRelationFilterDisplayValue } from '@/views/hooks/useComputeRecordRelationFilterDisplayValue';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useGetRecordFilterChipLabels } from '@/views/hooks/useGetRecordFilterChipLabels';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';

export const useComputeRecordRelationFilterChipLabels = ({
  recordFilter,
}: {
  recordFilter: RecordFilter;
}) => {
  const { t } = useLingui();
  const { getRecordFilterChipLabels } = useGetRecordFilterChipLabels();

  const { displayValue, loading } = useComputeRecordRelationFilterDisplayValue({
    recordFilter,
  });

  const labels = getRecordFilterChipLabels({
    recordFilter: isNonEmptyString(displayValue)
      ? { ...recordFilter, displayValue }
      : recordFilter,
  });

  return loading ? { ...labels, valueLabel: t`Loading...` } : labels;
};
