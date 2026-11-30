import { Temporal } from 'temporal-polyfill';
import { RecordFilterOperand } from 'twenty-shared/types';
import { doNotTranslate } from 'twenty-shared/i18n';

export const convertDateTimeFilterValue = (
  currentValue: string,
  targetOperand: RecordFilterOperand,
  userTimezone: string,
): string => {
  const zonedDateToUse = Temporal.Now.zonedDateTimeISO(userTimezone);

  if (targetOperand === RecordFilterOperand.IS) {
    try {
      const existingZoned = currentValue.includes(doNotTranslate('T'))
        ? Temporal.Instant.from(currentValue).toZonedDateTimeISO(userTimezone)
        : Temporal.PlainDate.from(currentValue).toZonedDateTime(userTimezone);

      return existingZoned.toPlainDate().toString();
    } catch {
      return zonedDateToUse.toPlainDate().toString();
    }
  } else {
    try {
      const existingPlainDate = Temporal.PlainDate.from(currentValue);
      const currentTime = zonedDateToUse.toPlainTime();
      const zonedFromPlain = existingPlainDate.toZonedDateTime({
        timeZone: userTimezone,
        plainTime: currentTime,
      });
      return zonedFromPlain.toInstant().toString();
    } catch {
      return zonedDateToUse.toInstant().toString();
    }
  }
};
