import {
  isAppEventTriggerManifestSettings,
  type LogicFunctionManifest,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export const listLogicFunctionManifestTriggerTypes = ({
  cronTriggerSettings,
  eventTriggerSettings,
  databaseEventTriggerSettings,
  httpRouteTriggerSettings,
  triggers = [],
}: Pick<
  LogicFunctionManifest,
  | 'cronTriggerSettings'
  | 'eventTriggerSettings'
  | 'databaseEventTriggerSettings'
  | 'httpRouteTriggerSettings'
  | 'triggers'
>): TriggerType[] => {
  const eventSettings = [
    eventTriggerSettings ?? databaseEventTriggerSettings,
    ...triggers.map((trigger) =>
      trigger.type === 'EVENT' ? trigger.settings : undefined,
    ),
  ].filter(isDefined);

  return [
    ...eventSettings.map((settings) =>
      isAppEventTriggerManifestSettings(settings)
        ? 'APP_EVENT'
        : 'DATABASE_EVENT',
    ),
    ...(isDefined(cronTriggerSettings) ? (['CRON'] as const) : []),
    ...(isDefined(httpRouteTriggerSettings) ? (['ROUTE'] as const) : []),
    ...triggers.flatMap(({ type }) => (type === 'EVENT' ? [] : [type])),
  ];
};
