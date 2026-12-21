import { t } from '@lingui/core/macro';
import { intervalToDuration, isValid, parseISO } from 'date-fns';
import { isDefined } from 'twenty-shared/utils';

const RELATIVE_TIME_UNITS = [
  'years',
  'months',
  'days',
  'hours',
  'minutes',
] as const;
const NOW_THRESHOLD_IN_SECONDS = 30;

export const formatCompactRelativeTime = ({
  isoDate,
  locale,
}: {
  isoDate: string;
  locale: string;
}) => {
  const date = parseISO(isoDate);

  if (!isValid(date)) {
    return '';
  }

  const duration = intervalToDuration({ start: new Date(), end: date });
  const formatter = new Intl.RelativeTimeFormat(locale, {
    style: 'narrow',
  });

  for (const unit of RELATIVE_TIME_UNITS) {
    const value = duration[unit];

    if (isDefined(value)) {
      return formatter.format(value, unit);
    }
  }

  const seconds = duration.seconds ?? 0;

  return Math.abs(seconds) < NOW_THRESHOLD_IN_SECONDS
    ? t`now`
    : formatter.format(seconds, 'second');
};
