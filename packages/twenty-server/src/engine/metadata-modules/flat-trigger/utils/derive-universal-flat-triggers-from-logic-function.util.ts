import { getLogicFunctionTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import { type FlatTriggerDerivationLookup } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-derivation-lookup.type';
import {
  deriveUniversalTriggerSettings,
  type LegacyTriggerSettings,
} from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-settings.util';
import { type UniversalFlatLogicFunction } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-logic-function.type';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

export const deriveUniversalFlatTriggersFromLogicFunction = ({
  universalFlatLogicFunction: {
    universalIdentifier: logicFunctionUniversalIdentifier,
    applicationUniversalIdentifier,
    deletedAt,
    cronTriggerSettings,
    databaseEventTriggerSettings,
    appEventTriggerSettings,
    httpRouteTriggerSettings,
    createdAt,
    updatedAt,
  },
  lookup,
}: {
  universalFlatLogicFunction: Pick<
    UniversalFlatLogicFunction,
    | 'universalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'deletedAt'
    | 'cronTriggerSettings'
    | 'databaseEventTriggerSettings'
    | 'appEventTriggerSettings'
    | 'httpRouteTriggerSettings'
    | 'createdAt'
    | 'updatedAt'
  >;
  lookup: FlatTriggerDerivationLookup;
}): UniversalFlatTrigger[] => {
  if (isDefined(deletedAt)) {
    return [];
  }

  const legacyTriggers: LegacyTriggerSettings[] = [
    ...(isDefined(cronTriggerSettings?.pattern)
      ? [{ type: 'CRON' as const, settings: cronTriggerSettings }]
      : []),
    ...(isDefined(databaseEventTriggerSettings)
      ? [
          {
            type: 'DATABASE_EVENT' as const,
            settings: databaseEventTriggerSettings,
          },
        ]
      : []),
    ...(isDefined(appEventTriggerSettings)
      ? [{ type: 'APP_EVENT' as const, settings: appEventTriggerSettings }]
      : []),
    ...(isDefined(httpRouteTriggerSettings?.path)
      ? [
          {
            type: 'ROUTE' as const,
            settings: {
              path: httpRouteTriggerSettings.path,
              httpMethods: [httpRouteTriggerSettings.httpMethod],
              // The route service authenticates on any flag but a missing or false one
              isAuthRequired:
                isDefined(httpRouteTriggerSettings.isAuthRequired) &&
                httpRouteTriggerSettings.isAuthRequired !== false,
              ...(isDefined(
                httpRouteTriggerSettings.forwardedRequestHeaders,
              ) && {
                forwardedRequestHeaders:
                  httpRouteTriggerSettings.forwardedRequestHeaders,
              }),
            },
          },
        ]
      : []),
  ];

  return legacyTriggers.flatMap((legacyTrigger) => {
    const universalSettings = deriveUniversalTriggerSettings({
      legacyTrigger,
      applicationUniversalIdentifier,
      lookup,
    });

    if (!isDefined(universalSettings)) {
      return [];
    }

    return [
      {
        universalIdentifier: getLogicFunctionTriggerUniversalIdentifier({
          applicationUniversalIdentifier,
          logicFunctionUniversalIdentifier,
          triggerType: legacyTrigger.type,
        }),
        applicationUniversalIdentifier,
        type: legacyTrigger.type,
        universalSettings,
        isActive: true,
        logicFunctionUniversalIdentifier,
        agentUniversalIdentifier: null,
        workflowUniversalIdentifier: null,
        ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
        targetSettings: null,
        createdAt,
        updatedAt,
      },
    ];
  });
};
