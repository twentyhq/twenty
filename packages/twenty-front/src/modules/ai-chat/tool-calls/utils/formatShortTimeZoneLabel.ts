import { isNonEmptyString } from '@sniptt/guards';
import { formatInTimeZone } from 'date-fns-tz';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

const formatGmtOffset = ({
  timeZone,
  referenceDate,
}: {
  timeZone: string;
  referenceDate: Date;
}) => {
  try {
    return formatInTimeZone(referenceDate, timeZone, doNotTranslate('O'));
  } catch {
    return undefined;
  }
};

export const formatShortTimeZoneLabel = ({
  timeZone,
  referenceDate = new Date(),
}: {
  timeZone: string;
  referenceDate?: Date;
}) => {
  const gmtOffset = formatGmtOffset({ timeZone, referenceDate });

  if (!isDefined(gmtOffset)) {
    return timeZone;
  }

  const ianaTimeZoneParts = timeZone.split('/');
  const location =
    ianaTimeZoneParts.length > 1
      ? ianaTimeZoneParts.slice(-1)[0].replaceAll('_', ' ')
      : undefined;

  return isNonEmptyString(location)
    ? doNotTranslate(`${location} · ${gmtOffset}`)
    : gmtOffset;
};
