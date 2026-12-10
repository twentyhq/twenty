import { getRecordCalendarDateRangeBoundFilters } from '@/object-record/record-calendar/utils/getRecordCalendarDateRangeBoundFilters';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { combineFilters } from 'twenty-shared/utils';
import { type Temporal } from 'temporal-polyfill';

export const getRecordCalendarDayRemainingRecordsFilter = ({
  calendarFieldName,
  isDateTimeField,
  day,
  timeZone,
  loadedRecordIds,
}: {
  calendarFieldName: string;
  isDateTimeField: boolean;
  day: Temporal.PlainDate;
  timeZone: string;
  loadedRecordIds: string[];
}): RecordGqlOperationFilter =>
  combineFilters([
    ...getRecordCalendarDateRangeBoundFilters({
      calendarFieldName,
      isDateTimeField,
      firstDay: day,
      lastDay: day,
      timeZone,
    }),
    { not: { id: { in: loadedRecordIds } } },
  ]);
