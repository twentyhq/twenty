import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { assertUnreachable } from 'twenty-shared/utils';

const DEFAULT_CRON_PATTERN = '0 */1 * * *'; // Every hour

export const getDefaultTriggerSchedule = (
  scheduleType: TriggerSchedule['type'],
): TriggerSchedule => {
  switch (scheduleType) {
    case 'DAYS':
      return { type: scheduleType, schedule: { day: 1, hour: 0, minute: 0 } };
    case 'HOURS':
      return { type: scheduleType, schedule: { hour: 1, minute: 0 } };
    case 'MINUTES':
      return { type: scheduleType, schedule: { minute: 1 } };
    case 'CUSTOM':
      return { type: scheduleType, pattern: DEFAULT_CRON_PATTERN };
  }

  return assertUnreachable(scheduleType, 'Invalid cron trigger interval');
};
