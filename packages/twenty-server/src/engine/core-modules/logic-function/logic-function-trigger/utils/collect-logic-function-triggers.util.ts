import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type LogicFunctionTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
export const collectLogicFunctionTriggers = (flatLogicFunctionMaps: {
  byUniversalIdentifier: Partial<
    Record<
      string,
      Pick<
        FlatLogicFunction,
        | 'id'
        | 'universalIdentifier'
        | 'applicationId'
        | 'deletedAt'
        | 'retryLimit'
        | 'cronTriggerSettings'
        | 'databaseEventTriggerSettings'
        | 'appEventTriggerSettings'
      >
    >
  >;
}): DispatchableTrigger<LogicFunctionTriggerTarget>[] =>
  Object.values(flatLogicFunctionMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter((logicFunction) => !isDefined(logicFunction.deletedAt))
    .flatMap((logicFunction) => {
      const base = {
        universalIdentifier: logicFunction.universalIdentifier,
        applicationId: logicFunction.applicationId,
        target: {
          type: 'LOGIC_FUNCTION' as const,
          logicFunctionId: logicFunction.id,
          logicFunctionUniversalIdentifier: logicFunction.universalIdentifier,
          retryLimit: logicFunction.retryLimit,
        },
      };
      const {
        cronTriggerSettings,
        databaseEventTriggerSettings,
        appEventTriggerSettings,
      } = logicFunction;

      return [
        ...(isDefined(cronTriggerSettings?.pattern)
          ? [{ ...base, type: 'CRON' as const, settings: cronTriggerSettings }]
          : []),
        ...(isDefined(databaseEventTriggerSettings)
          ? [
              {
                ...base,
                type: 'DATABASE_EVENT' as const,
                settings: databaseEventTriggerSettings,
              },
            ]
          : []),
        ...(isDefined(appEventTriggerSettings)
          ? [
              {
                ...base,
                type: 'APP_EVENT' as const,
                settings: appEventTriggerSettings,
              },
            ]
          : []),
      ];
    });
