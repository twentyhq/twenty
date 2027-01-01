import { isDefined } from 'twenty-shared/utils';

import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';

const DAYS_PATTERN = /^(\d+) (\d+) \*\/(\d+) \* \*$/;
const HOURS_PATTERN = /^(\d+) \*\/(\d+) \* \* \*$/;
const MINUTES_PATTERN = /^\*\/(\d+) \* \* \* \*$/;

export const convertCronExpressionToSchedule = (
  cronExpression: string,
): TriggerSchedule => {
  const pattern = cronExpression.trim();

  const daysMatch = pattern.match(DAYS_PATTERN);

  if (isDefined(daysMatch)) {
    return {
      type: 'DAYS',
      schedule: {
        minute: Number(daysMatch[1]),
        hour: Number(daysMatch[2]),
        day: Number(daysMatch[3]),
      },
    };
  }

  const hoursMatch = pattern.match(HOURS_PATTERN);

  if (isDefined(hoursMatch)) {
    return {
      type: 'HOURS',
      schedule: {
        minute: Number(hoursMatch[1]),
        hour: Number(hoursMatch[2]),
      },
    };
  }

  const minutesMatch = pattern.match(MINUTES_PATTERN);

  if (isDefined(minutesMatch)) {
    return {
      type: 'MINUTES',
      schedule: { minute: Number(minutesMatch[1]) },
    };
  }

  return { type: 'CUSTOM', pattern };
};
