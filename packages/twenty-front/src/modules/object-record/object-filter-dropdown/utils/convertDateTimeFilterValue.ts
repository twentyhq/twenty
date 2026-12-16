import { Temporal } from 'temporal-polyfill';
import { RecordFilterOperand } from 'twenty-shared/types';
import { plainDateOrInstantFilterValueSchema } from 'twenty-shared/utils';

export const convertDateTimeFilterValue = ({
  value,
  targetOperand,
  timeZone,
}: {
  value: string;
  targetOperand: RecordFilterOperand;
  timeZone: string;
}): string | null => {
  const parsedValue = plainDateOrInstantFilterValueSchema.safeParse(value);

  if (!parsedValue.success) {
    return null;
  }

  const plainDateOrInstant = parsedValue.data;

  if (targetOperand === RecordFilterOperand.IS) {
    return plainDateOrInstant instanceof Temporal.Instant
      ? plainDateOrInstant.toZonedDateTimeISO(timeZone).toPlainDate().toString()
      : plainDateOrInstant.toString();
  }

  if (plainDateOrInstant instanceof Temporal.Instant) {
    return plainDateOrInstant.toString();
  }

  return plainDateOrInstant
    .toZonedDateTime({
      timeZone,
      plainTime: Temporal.Now.zonedDateTimeISO(timeZone).toPlainTime(),
    })
    .toInstant()
    .toString();
};
