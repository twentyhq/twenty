import { isNonEmptyString } from '@sniptt/guards';
import {
  type CronTriggerSettings,
  isValidCronPattern,
} from 'twenty-shared/application';
import {
  CRON_TRIGGER_MAX_SPREAD_MS,
  CRON_TRIGGER_MIN_SPREAD_MS,
  isValidCronTriggerSpreadMs,
} from 'twenty-shared/logic-function';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

export const getCronTriggerSettingsErrors = ({
  settings,
  subject,
}: {
  settings: CronTriggerSettings;
  subject: string;
}): string[] => {
  if (!isPlainObject(settings)) {
    return [`${subject} must have settings`];
  }

  const { pattern, spreadMs } = settings;

  return [
    ...(isNonEmptyString(pattern) && isValidCronPattern(pattern)
      ? []
      : [`${subject} pattern '${pattern}' is not a valid cron pattern`]),
    ...(isDefined(spreadMs) && !isValidCronTriggerSpreadMs(spreadMs)
      ? [
          `${subject} spreadMs must be an integer between ${CRON_TRIGGER_MIN_SPREAD_MS} and ${CRON_TRIGGER_MAX_SPREAD_MS}`,
        ]
      : []),
  ];
};
