import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { turnPlainDateIntoUserTimeZoneInstantString } from 'twenty-shared/utils';
import { type Temporal } from 'temporal-polyfill';

export const getRecordCalendarDateRangeBoundFilters = ({
  calendarFieldName,
  isDateTimeField,
  firstDay,
  lastDay,
  timeZone,
}: {
  calendarFieldName: string;
  isDateTimeField: boolean;
  firstDay: Temporal.PlainDate;
  lastDay: Temporal.PlainDate;
  timeZone: string;
}): RecordGqlOperationFilter[] => {
  const formatDay = (day: Temporal.PlainDate) =>
    isDateTimeField
      ? turnPlainDateIntoUserTimeZoneInstantString(day, timeZone)
      : day.toString();

  return [
    { [calendarFieldName]: { gte: formatDay(firstDay) } },
    { [calendarFieldName]: { lt: formatDay(lastDay.add({ days: 1 })) } },
  ];
};
