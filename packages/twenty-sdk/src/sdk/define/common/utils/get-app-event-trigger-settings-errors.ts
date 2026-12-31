import { isString } from '@sniptt/guards';
import { type AppEventTriggerManifestSettings } from 'twenty-shared/application';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { validate as uuidValidate } from 'uuid';

export const getAppEventTriggerSettingsErrors = ({
  settings,
  subject,
}: {
  settings: Pick<
    AppEventTriggerManifestSettings,
    'eventUniversalIdentifier' | 'condition'
  >;
  subject: string;
}): string[] => {
  if (!isPlainObject(settings)) {
    return [`${subject} settings must be an object`];
  }

  if (!uuidValidate(settings.eventUniversalIdentifier)) {
    return [`${subject} eventUniversalIdentifier must be a valid UUID`];
  }

  if (isDefined(settings.condition) && !isString(settings.condition)) {
    return [`${subject} condition must be text`];
  }

  return [];
};
