import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import {
  combineFilters,
  turnPlainDateIntoUserTimeZoneInstantString,
} from 'twenty-shared/utils';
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
}): RecordGqlOperationFilter => {
  const formatDay = (plainDate: Temporal.PlainDate) =>
    isDateTimeField
      ? turnPlainDateIntoUserTimeZoneInstantString(plainDate, timeZone)
      : plainDate.toString();

  return combineFilters([
    { [calendarFieldName]: { gte: formatDay(day) } },
    { [calendarFieldName]: { lt: formatDay(day.add({ days: 1 })) } },
    { not: { id: { in: loadedRecordIds } } },
  ]);
};
