import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';
import { isDefined } from 'twenty-shared/utils';
import { format, isValid } from 'date-fns';
import { getDateTimeFormatStringForDatePickerInputMask } from '~/utils/date-utils';

export const useParseJSDateToIMaskDateTimeInputString = () => {
  const { dateFormat, timeFormat } = useDateTimeFormat();

  const parseJSDateToDateTimeInputString = (date: Date) => {
    if (!isDefined(date) || !isValid(date)) {
      return '';
    }

    const parsingFormat = getDateTimeFormatStringForDatePickerInputMask({
      dateFormat,
      timeFormat,
    });

    return format(date, parsingFormat);
  };

  return {
    parseJSDateToDateTimeInputString,
  };
};
