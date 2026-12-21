import { isNonEmptyString } from '@sniptt/guards';

import { type useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';

const MAXIMUM_DISPLAYED_DECIMALS = 20;

export const getFormattedRecordFilterNumberValue = ({
  recordFilter,
  formatNumber,
}: {
  recordFilter: Pick<RecordFilter, 'type' | 'value'>;
  formatNumber: ReturnType<typeof useNumberFormat>['formatNumber'];
}): string | undefined => {
  if (recordFilter.type !== 'NUMBER' && recordFilter.type !== 'CURRENCY') {
    return undefined;
  }

  const numericValue = Number(recordFilter.value);

  if (!isNonEmptyString(recordFilter.value) || !Number.isFinite(numericValue)) {
    return undefined;
  }

  return formatNumber(numericValue, { decimals: MAXIMUM_DISPLAYED_DECIMALS });
};
