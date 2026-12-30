import { isDefined } from 'twenty-shared/utils';

import { type TriggerSettings } from '@/triggers/types/TriggerSettings';

// The API refuses unknown settings and reads an absent setting, not null, as unset
export const buildTriggerSettingsInput = (settings: TriggerSettings) =>
  Object.fromEntries(
    Object.entries(settings).filter(
      ([key, value]) => key !== '__typename' && isDefined(value),
    ),
  );
