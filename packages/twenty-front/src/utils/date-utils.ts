import { isDate, isNumber, isString } from '@sniptt/guards';
import {
  differenceInCalendarDays,
  differenceInDays,
  differenceInMinutes,
  differenceInYears,
  format,
  formatDistance,
  formatDistanceToNow,
  isToday,
  isValid,
  parseISO,
  type Locale,
} from 'date-fns';
import {
  daysInWeek,
  minutesInDay,
  minutesInHour,
  minutesInMonth,
  minutesInYear,
} from 'date-fns/constants';

import { DateFormat } from '@/localization/constants/DateFormat';
import { TimeFormat } from '@/localization/constants/TimeFormat';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

import { i18n } from '@lingui/core';
import { plural, t } from '@lingui/core/macro';
import { logError } from './logError';

// TODO: review all of this with Temporal
// - also break down this into small files
export const parseDate = (dateToParse: Date | string | number): Date => {
  if (dateToParse === 'now') {
    return new Date();
  }

  let formattedDate: Date | null = null;

  if (dateToParse === '' || dateToParse === 0) {
    throw new CustomError(
      doNotTranslate(`Invalid date passed to formatPastDate: "${dateToParse}"`),
      'INVALID_DATE_FORMAT',
    );
  } else if (isString(dateToParse)) {
    formattedDate = parseISO(dateToParse);
  } else if (isDate(dateToParse)) {
    formattedDate = dateToParse;
  } else if (isNumber(dateToParse)) {
    formattedDate = new Date(dateToParse);
  }

  if (!formattedDate) {
    throw new CustomError(
      doNotTranslate(`Invalid date passed to formatPastDate: "${dateToParse}"`),
      'INVALID_DATE_FORMAT',
    );
  }

  if (!isValid(formattedDate)) {
    throw new CustomError(
      doNotTranslate(`Invalid date passed to formatPastDate: "${dateToParse}"`),
      'INVALID_DATE_FORMAT',
    );
  }

  return formattedDate;
};

export const formatDate = (
  dateToFormat: Date | string | number,
  formatString: string,
) => {
  try {
    const parsedDate = parseDate(dateToFormat);
    return format(parsedDate, formatString);
  } catch (error) {
    logError(error);
    return '';
  }
};

export const beautifyExactDateTime = (
  dateToBeautify: Date | string | number,
) => {
  const parsedDate = parseDate(dateToBeautify);
  const isTodayDate = isToday(parsedDate);
  const dateFormat = doNotTranslate(
    isTodayDate ? 'HH:mm' : 'MMM d, yyyy · HH:mm',
  );
  return formatDate(dateToBeautify, dateFormat);
};

export const beautifyExactDate = (dateToBeautify: Date | string | number) => {
  const parsedDate = parseDate(dateToBeautify);
  const isTodayDate = isToday(parsedDate);
  if (isTodayDate) {
    return t`Today`;
  }
  return formatDate(dateToBeautify, doNotTranslate('MMM d, yyyy'));
};

export const beautifyPastDateRelativeToNow = (
  pastDate: Date | string | number,
  locale?: Locale,
) => {
  try {
    const parsedDate = parseDate(pastDate);
    const now = new Date();
    const diffInSeconds = Math.abs(
      (now.getTime() - parsedDate.getTime()) / 1000,
    );

    if (diffInSeconds < 30) {
      return t`now`;
    }

    return formatDistanceToNow(parsedDate, {
      addSuffix: true,
      locale,
      includeSeconds: true,
    });
  } catch (error) {
    logError(error);
    return '';
  }
};

const MAX_COMPACT_WEEKS = 4;

export const beautifyPastDateRelativeToNowShort = ({
  pastDate,
  addSuffix = false,
  locale,
}: {
  pastDate: Date | string | number;
  addSuffix?: boolean;
  locale?: string;
}) => {
  try {
    const parsedDate = parseDate(pastDate);
    const minutes = differenceInMinutes(parsedDate, new Date());
    const absoluteMinutes = Math.abs(minutes);

    if (minutes === 0) {
      return t`now`;
    }

    const formatter = addSuffix
      ? new Intl.RelativeTimeFormat(locale, { style: 'narrow' })
      : undefined;

    if (absoluteMinutes < minutesInHour) {
      return formatter?.format(minutes, 'minute') ?? `${absoluteMinutes}m`;
    }

    if (absoluteMinutes < minutesInDay) {
      const hours = Math.trunc(minutes / minutesInHour);

      return formatter?.format(hours, 'hour') ?? `${Math.abs(hours)}h`;
    }

    const days = Math.trunc(minutes / minutesInDay);
    const weeks = Math.floor(Math.abs(days) / daysInWeek);

    if (!addSuffix && weeks > 0 && weeks <= MAX_COMPACT_WEEKS) {
      return `${weeks}w`;
    }

    if (absoluteMinutes < minutesInMonth) {
      return formatter?.format(days, 'day') ?? `${Math.abs(days)}d`;
    }

    if (absoluteMinutes < minutesInYear) {
      const months = Math.trunc(minutes / minutesInMonth);

      return formatter?.format(months, 'month') ?? `${Math.abs(months)}mo`;
    }

    const years = Math.trunc(minutes / minutesInYear);

    return formatter?.format(years, 'year') ?? `${Math.abs(years)}y`;
  } catch (error) {
    logError(error);

    return '';
  }
};

export const hasDatePassed = (date: Date | string | number) => {
  try {
    const parsedDate = parseDate(date);

    return differenceInCalendarDays(new Date(), parsedDate) >= 1;
  } catch (error) {
    logError(error);
    return false;
  }
};

export const beautifyDateDiff = (
  date: string,
  dateToCompareWith?: string,
  short = false,
  locale?: Locale,
) => {
  if (!short && isDefined(locale)) {
    const fromDate = new Date(date);
    const toDate = dateToCompareWith ? new Date(dateToCompareWith) : new Date();
    return formatDistance(fromDate, toDate, { locale });
  }

  const fromDate = parseISO(date);
  const toDate = dateToCompareWith ? parseISO(dateToCompareWith) : new Date();

  const years = differenceInYears(fromDate, toDate);
  const startDateForDayCalculation = new Date(toDate);
  startDateForDayCalculation.setFullYear(
    startDateForDayCalculation.getFullYear() + years,
  );
  const days = differenceInDays(fromDate, startDateForDayCalculation);

  let result = '';

  if (years !== 0) {
    result = plural(Math.abs(years), {
      one: `${years} year`,
      other: `${years} years`,
    });

    if (short) {
      return result;
    }
  }

  if (years !== 0 && days !== 0) {
    result += ` ${t`and`} `;
  }

  if (days !== 0) {
    const daysPart = plural(Math.abs(days), {
      one: `${days} day`,
      other: `${days} days`,
    });
    result += daysPart;
  }

  return result;
};

export const formatToHumanReadableDate = (date: Date | string) => {
  const parsedJSDate = parseDate(date);

  return i18n.date(parsedJSDate, { dateStyle: 'medium' });
};

const getTimePattern = (timeFormat: TimeFormat) => {
  return doNotTranslate(
    timeFormat === TimeFormat.HOUR_12 ? 'hh:mm a' : 'HH:mm',
  );
};

export const getDateTimeFormatStringForDatePickerInputMask = ({
  dateFormat,
  timeFormat,
}: {
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
}): string => {
  const timePattern = getTimePattern(timeFormat);
  switch (dateFormat) {
    case DateFormat.DAY_FIRST:
      return `dd/MM/yyyy ${timePattern}`;
    case DateFormat.YEAR_FIRST:
      return `yyyy-MM-dd ${timePattern}`;
    case DateFormat.MONTH_FIRST:
    default:
      return doNotTranslate(`MM/dd/yyyy ${timePattern}`);
  }
};

export const getDateFormatStringForDatePickerInputMask = (
  dateFormat: DateFormat,
): string => {
  switch (dateFormat) {
    case DateFormat.DAY_FIRST:
      return `dd/MM/yyyy`;
    case DateFormat.YEAR_FIRST:
      return `yyyy-MM-dd`;
    case DateFormat.MONTH_FIRST:
    default:
      return doNotTranslate(`MM/dd/yyyy`);
  }
};
