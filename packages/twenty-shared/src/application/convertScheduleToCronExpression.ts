import { type TriggerSchedule } from '@/application/triggerScheduleType';

export const convertScheduleToCronExpression = (
  triggerSchedule: TriggerSchedule,
): string => {
  switch (triggerSchedule.type) {
    case 'CUSTOM':
      return triggerSchedule.pattern;
    case 'DAYS':
      return `${triggerSchedule.schedule.minute} ${triggerSchedule.schedule.hour} */${triggerSchedule.schedule.day} * *`;
    case 'HOURS':
      return `${triggerSchedule.schedule.minute} */${triggerSchedule.schedule.hour} * * *`;
    case 'MINUTES':
      return `*/${triggerSchedule.schedule.minute} * * * *`;
  }
};
