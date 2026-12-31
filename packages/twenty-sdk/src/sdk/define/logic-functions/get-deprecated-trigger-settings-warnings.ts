import { isDefined } from 'twenty-shared/utils';

import { type LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';

const DEPRECATED_TRIGGER_SETTINGS_KEYS = [
  'cronTriggerSettings',
  'eventTriggerSettings',
  'databaseEventTriggerSettings',
  'httpRouteTriggerSettings',
] as const;

export const getDeprecatedTriggerSettingsWarnings = (
  config: Pick<LogicFunctionConfig, 'name' | 'universalIdentifier'> &
    Partial<Record<(typeof DEPRECATED_TRIGGER_SETTINGS_KEYS)[number], unknown>>,
): string[] => {
  const deprecatedKeys = DEPRECATED_TRIGGER_SETTINGS_KEYS.filter((key) =>
    isDefined(config[key]),
  );

  return deprecatedKeys.length > 0
    ? [
        `Logic function "${config.name ?? config.universalIdentifier}" uses deprecated properties: ${deprecatedKeys.join(', ')}. Move them to its triggers list, which needs Twenty 2.78 or later. Remove each one you move, or the function runs twice. They keep working and will be removed in a future version.`,
      ]
    : [];
};
