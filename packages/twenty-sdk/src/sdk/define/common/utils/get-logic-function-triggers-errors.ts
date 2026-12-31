import { isBoolean } from '@sniptt/guards';
import {
  isAppEventTriggerManifestSettings,
  type LogicFunctionTriggerManifest,
  MAX_TRIGGERS_PER_TARGET,
} from 'twenty-shared/application';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { validate as uuidValidate } from 'uuid';

import { type LooseEnumValues } from '@/sdk/define/common/types/loose-enum-values.type';
import { getAppEventTriggerSettingsErrors } from '@/sdk/define/common/utils/get-app-event-trigger-settings-errors';
import { getCronTriggerSettingsErrors } from '@/sdk/define/common/utils/get-cron-trigger-settings-errors';
import { getRecordEventTriggerSettingsErrors } from '@/sdk/define/common/utils/get-record-event-trigger-settings-errors';
import { getRouteTriggerSettingsErrors } from '@/sdk/define/common/utils/get-route-trigger-settings-errors';

const SUBJECT = 'Logic function trigger';

const TRIGGER_TYPES: LogicFunctionTriggerManifest['type'][] = [
  'CRON',
  'EVENT',
  'ROUTE',
];

const getSettingsErrors = (
  trigger: LooseEnumValues<LogicFunctionTriggerManifest>,
): string[] => {
  if (!TRIGGER_TYPES.includes(trigger.type)) {
    return [`${SUBJECT} type must be one of: ${TRIGGER_TYPES.join(', ')}`];
  }

  if (trigger.type === 'CRON') {
    return getCronTriggerSettingsErrors({
      settings: trigger.settings,
      subject: SUBJECT,
    });
  }

  if (trigger.type === 'ROUTE') {
    return getRouteTriggerSettingsErrors({
      settings: trigger.settings,
      subject: SUBJECT,
    });
  }

  if (!isPlainObject(trigger.settings)) {
    return [`${SUBJECT} must have settings`];
  }

  return isAppEventTriggerManifestSettings(trigger.settings)
    ? getAppEventTriggerSettingsErrors({
        settings: trigger.settings,
        subject: SUBJECT,
      })
    : getRecordEventTriggerSettingsErrors({
        settings: trigger.settings,
        subject: SUBJECT,
      });
};

export const getLogicFunctionTriggersErrors = (
  triggers: LooseEnumValues<LogicFunctionTriggerManifest>[],
): string[] => {
  if (!Array.isArray(triggers)) {
    return ['Logic function triggers must be a list'];
  }

  const errors: string[] = [];

  if (triggers.length > MAX_TRIGGERS_PER_TARGET) {
    errors.push(
      `Logic function cannot have more than ${MAX_TRIGGERS_PER_TARGET} triggers`,
    );
  }

  const triggerIdentifiers = triggers.map(
    ({ universalIdentifier }) => universalIdentifier,
  );

  if (new Set(triggerIdentifiers).size !== triggerIdentifiers.length) {
    errors.push(`${SUBJECT} universalIdentifiers must be unique`);
  }

  for (const trigger of triggers) {
    if (!uuidValidate(trigger.universalIdentifier)) {
      errors.push(`${SUBJECT} universalIdentifier must be a valid UUID`);
    }

    if (isDefined(trigger.isActive) && !isBoolean(trigger.isActive)) {
      errors.push(`${SUBJECT} isActive must be true or false`);
    }

    errors.push(...getSettingsErrors(trigger));
  }

  return errors;
};
