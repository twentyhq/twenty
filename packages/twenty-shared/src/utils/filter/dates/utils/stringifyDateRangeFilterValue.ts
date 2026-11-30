import { type DateRangeFilterValue } from '@/utils/filter/dates/types/DateRangeFilterValue';

export const stringifyDateRangeFilterValue = ({
  start,
  end,
}: DateRangeFilterValue): string => JSON.stringify({ start, end });
