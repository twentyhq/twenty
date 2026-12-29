import { isNonEmptyString } from '@sniptt/guards';
import { CronExpressionParser } from 'cron-parser';
import { isValidCronTriggerSpreadMs } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';

export const isValidLegacyCronTriggerSettings = ({
  pattern,
  spreadMs,
}: {
  pattern: unknown;
  spreadMs: unknown;
}): boolean => {
  if (!isNonEmptyString(pattern)) {
    return false;
  }

  try {
    CronExpressionParser.parse(pattern);
  } catch {
    return false;
  }

  return !isDefined(spreadMs) || isValidCronTriggerSpreadMs(spreadMs);
};
