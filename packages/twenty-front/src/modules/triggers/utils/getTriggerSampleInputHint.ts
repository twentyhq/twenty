import { t } from '@lingui/core/macro';
import { HTTPMethod } from 'twenty-shared/types';

import { type TriggerSettings } from '@/triggers/types/TriggerSettings';

export const getTriggerSampleInputHint = (
  settings: TriggerSettings,
): string => {
  switch (settings.__typename) {
    case 'TriggerCronSettings':
      return t`Schedules pass no payload, so your handler receives an empty object.`;
    case 'TriggerRouteSettings':
      return settings.httpMethods.at(0) === HTTPMethod.GET
        ? t`Your handler receives this object. The body is empty because GET requests carry no payload.`
        : t`Your handler receives this object. The body holds the parsed JSON sent by the client.`;
    case 'TriggerDatabaseEventSettings':
      return settings.batchMode === true
        ? t`Your handler receives one entry in "events" per record changed. "after" holds the new state, "before" the previous one, and "updatedFields" the names of the fields that changed.`
        : t`Your handler receives this event object. "after" holds the new state, "before" the previous one (null for created), and "updatedFields" lists the field names that changed on update.`;
    case 'TriggerAppEventSettings':
      return t`Your handler receives this event object. "properties" holds what the app sent with the event.`;
  }
};
