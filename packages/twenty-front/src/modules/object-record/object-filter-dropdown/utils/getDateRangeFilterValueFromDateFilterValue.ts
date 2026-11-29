import { Temporal } from 'temporal-polyfill';
import {
  type DateRangeFilterValue,
  dateRangeFilterValueSchema,
  plainDateOrInstantFilterValueSchema,
} from 'twenty-shared/utils';

const getDayFromDateFilterValue = ({
  value,
  timeZone,
}: {
  value: string;
  timeZone: string;
}): Temporal.PlainDate => {
  const plainDateOrInstant =
    plainDateOrInstantFilterValueSchema.safeParse(value);

  if (!plainDateOrInstant.success) {
    return Temporal.Now.plainDateISO(timeZone);
  }

  if (plainDateOrInstant.data instanceof Temporal.Instant) {
    return plainDateOrInstant.data.toZonedDateTimeISO(timeZone).toPlainDate();
  }

  return plainDateOrInstant.data;
};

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

  const day = getDayFromDateFilterValue({
    value: value ?? '',
    timeZone,
  }).toString();

  return { start: day, end: day };
};
