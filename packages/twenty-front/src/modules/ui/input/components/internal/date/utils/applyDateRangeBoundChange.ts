import { type DateRangeFilterValue } from 'twenty-shared/utils';

export const applyDateRangeBoundChange = ({
  dateRange,
  bound,
  date,
}: {
  dateRange: DateRangeFilterValue;
  bound: keyof DateRangeFilterValue;
  date: string;
}): { dateRange: DateRangeFilterValue; isCrossingOtherBound: boolean } => {
  const isCrossingOtherBound =
    bound === 'start' ? date > dateRange.end : date < dateRange.start;

  return {
    dateRange: isCrossingOtherBound
      ? { start: date, end: date }
      : { ...dateRange, [bound]: date },
    isCrossingOtherBound,
  };
};
