import {
  isAppEventTriggerManifestSettings,
  type LogicFunctionManifest,
  type Manifest,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export const listLogicFunctionManifestTriggerTypes = ({
  logicFunctionManifest: {
    universalIdentifier,
    cronTriggerSettings,
    eventTriggerSettings,
    databaseEventTriggerSettings,
    httpRouteTriggerSettings,
  },
  triggers = [],
}: {
  logicFunctionManifest: Pick<
    LogicFunctionManifest,
    | 'universalIdentifier'
    | 'cronTriggerSettings'
    | 'eventTriggerSettings'
    | 'databaseEventTriggerSettings'
    | 'httpRouteTriggerSettings'
  >;
} & Pick<Manifest, 'triggers'>): TriggerType[] => {
  const ownTriggers = triggers.filter(
    ({ logicFunctionUniversalIdentifier }) =>
      logicFunctionUniversalIdentifier === universalIdentifier,
  );
  const eventSettings = [
    eventTriggerSettings ?? databaseEventTriggerSettings,
    ...ownTriggers.map((trigger) =>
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
    ...ownTriggers.flatMap(({ type }) => (type === 'EVENT' ? [] : [type])),
  ];
};
