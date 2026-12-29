import { isNonEmptyString } from '@sniptt/guards';
import { isValidCronPattern } from 'twenty-shared/application';

import { type TriggerSettings } from '@/triggers/types/TriggerSettings';

export const areTriggerSettingsComplete = (
  settings: TriggerSettings,
): boolean => {
  if (settings.__typename === 'TriggerCronSettings') {
    return isValidCronPattern(settings.pattern);
  }

  if (settings.__typename === 'TriggerRouteSettings') {
    return isNonEmptyString(settings.path?.trim());
  }

  return true;
};
