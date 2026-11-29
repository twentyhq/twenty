import { Temporal } from 'temporal-polyfill';
import {
  type DateRangeFilterValue,
  dateRangeFilterValueSchema,
  plainDateOrInstantFilterValueSchema,
} from 'twenty-shared/utils';

// A range keeps the day another date operand was set to, and starts on today otherwise
export const getDateRangeFilterValueFromDateFilterValue = ({
  value,
  timeZone,
}: {
  value: string | undefined;
  timeZone: string;
}): DateRangeFilterValue => {
  const dateRange = dateRangeFilterValueSchema.safeParse(value ?? '');

  if (dateRange.success) {
    return {
      start: dateRange.data.start.toString(),
      end: dateRange.data.end.toString(),
    };
  }

  const plainDateOrInstant = plainDateOrInstantFilterValueSchema.safeParse(
    value ?? '',
  );

  const day = (
    !plainDateOrInstant.success
      ? Temporal.Now.plainDateISO(timeZone)
      : plainDateOrInstant.data instanceof Temporal.Instant
        ? plainDateOrInstant.data.toZonedDateTimeISO(timeZone).toPlainDate()
        : plainDateOrInstant.data
  ).toString();

  return { start: day, end: day };
};
