import { isNonEmptyString } from '@sniptt/guards';

export const getTimeZoneAbbreviationSuffix = (
  timeZoneAbbreviation: string | null | undefined,
) =>
  isNonEmptyString(timeZoneAbbreviation) ? ` (${timeZoneAbbreviation})` : '';
