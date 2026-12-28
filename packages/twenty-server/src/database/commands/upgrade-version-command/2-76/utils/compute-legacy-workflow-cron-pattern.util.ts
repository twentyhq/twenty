import { isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

export const computeLegacyWorkflowCronPattern = (
  settings: Record<string, unknown>,
): string | undefined => {
  const schedule = isPlainObject(settings.schedule) ? settings.schedule : {};

  switch (settings.type) {
    case 'CUSTOM':
      return isString(settings.pattern) ? settings.pattern : undefined;
    case 'DAYS':
      return `${schedule.minute} ${schedule.hour} */${schedule.day} * *`;
    case 'HOURS':
      return `${schedule.minute} */${schedule.hour} * * *`;
    case 'MINUTES':
      return `*/${schedule.minute} * * * *`;
    default:
      return undefined;
  }
};
