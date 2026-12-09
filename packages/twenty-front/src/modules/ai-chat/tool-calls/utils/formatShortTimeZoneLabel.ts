import { isNonEmptyString } from '@sniptt/guards';
import { formatInTimeZone } from 'date-fns-tz';
import { doNotTranslate } from 'twenty-shared/i18n';

export const formatShortTimeZoneLabel = ({
  timeZone,
  referenceDate = new Date(),
}: {
  timeZone: string;
  referenceDate?: Date;
}) => {
  let gmtOffset: string;

  try {
    gmtOffset = formatInTimeZone(referenceDate, timeZone, doNotTranslate('O'));
  } catch {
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
