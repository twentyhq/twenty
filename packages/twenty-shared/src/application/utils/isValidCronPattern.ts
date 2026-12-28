import { isNonEmptyString } from '@sniptt/guards';
import { CronExpressionParser } from 'cron-parser';

export const isValidCronPattern = (pattern: string): boolean => {
  // cron-parser reads an empty pattern as "every minute"
  if (!isNonEmptyString(pattern)) {
    return false;
  }

  try {
    CronExpressionParser.parse(pattern);

    return true;
  } catch {
    return false;
  }
};
