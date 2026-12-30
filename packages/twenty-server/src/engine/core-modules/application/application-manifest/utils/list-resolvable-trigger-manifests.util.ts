import {
  getAgentTriggerUniversalIdentifier,
  getLogicFunctionTriggerUniversalIdentifier,
  isAppEventTriggerManifestSettings,
  type AgentManifest,
  type LogicFunctionManifest,
  type Manifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type ResolvableTriggerManifest } from 'src/engine/core-modules/application/application-manifest/types/resolvable-trigger-manifest.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

const listLogicFunctionTriggers = ({
  logicFunctionManifest: {
    universalIdentifier: logicFunctionUniversalIdentifier,
    name,
    cronTriggerSettings,
    eventTriggerSettings,
    databaseEventTriggerSettings,
    httpRouteTriggerSettings,
    triggers = [],
  },
  applicationUniversalIdentifier,
}: {
  logicFunctionManifest: LogicFunctionManifest;
  applicationUniversalIdentifier: string;
}): ResolvableTriggerManifest[] => {
  const subject = `Logic function ${name ?? logicFunctionUniversalIdentifier}`;
  const buildTrigger = ({
    triggerType,
    definition,
  }: {
    triggerType: Parameters<
      typeof getLogicFunctionTriggerUniversalIdentifier
    >[0]['triggerType'];
    definition: ResolvableTriggerManifest['definition'];
  }): ResolvableTriggerManifest => ({
    universalIdentifier: getLogicFunctionTriggerUniversalIdentifier({
      applicationUniversalIdentifier,
      logicFunctionUniversalIdentifier,
      triggerType,
    }),
    logicFunctionUniversalIdentifier,
    subject,
    definition,
  });
  // TODO: remove with the legacy databaseEventTriggerSettings / DATABASE_EVENT manifest form
  const eventSettings = eventTriggerSettings ?? databaseEventTriggerSettings;

  return [
    ...(isDefined(cronTriggerSettings?.pattern)
      ? [
          buildTrigger({
            triggerType: 'CRON',
            definition: { type: 'CRON', settings: cronTriggerSettings },
          }),
        ]
      : []),
    ...(isDefined(eventSettings)
      ? [
          buildTrigger({
            triggerType: isAppEventTriggerManifestSettings(eventSettings)
              ? 'APP_EVENT'
              : 'DATABASE_EVENT',
            definition: { type: 'EVENT', settings: eventSettings },
          }),
        ]
      : []),
    ...(isDefined(httpRouteTriggerSettings?.path)
      ? [
          buildTrigger({
            triggerType: 'ROUTE',
            definition: {
              type: 'ROUTE',
              settings: {
                path: httpRouteTriggerSettings.path,
                httpMethods: [httpRouteTriggerSettings.httpMethod],
                isAuthRequired: httpRouteTriggerSettings.isAuthRequired,
                forwardedRequestHeaders:
                  httpRouteTriggerSettings.forwardedRequestHeaders,
              },
            },
          }),
        ]
      : []),
    ...triggers.map((trigger) => ({
      universalIdentifier: trigger.universalIdentifier,
      isActive: trigger.isActive,
      logicFunctionUniversalIdentifier,
      subject,
      definition: trigger,
    })),
  ];
};

// Agent triggers synced before 2.78 have a derived identifier, which their row keeps
const resolveAgentTriggerUniversalIdentifier = ({
  existingFlatTriggerMaps,
  ...identifiers
}: Parameters<typeof getAgentTriggerUniversalIdentifier>[0] & {
  existingFlatTriggerMaps: AllFlatEntityMaps['flatTriggerMaps'];
}): string => {
  const derivedUniversalIdentifier =
    getAgentTriggerUniversalIdentifier(identifiers);

  return isDefined(
    existingFlatTriggerMaps.byUniversalIdentifier[derivedUniversalIdentifier],
  )
    ? derivedUniversalIdentifier
    : identifiers.agentTriggerId;
};

const listAgentTriggers = ({
  agentManifest: {
    universalIdentifier: agentUniversalIdentifier,
    name,
    triggers = [],
  },
  applicationUniversalIdentifier,
  existingFlatTriggerMaps,
}: {
  agentManifest: AgentManifest;
  applicationUniversalIdentifier: string;
  existingFlatTriggerMaps: AllFlatEntityMaps['flatTriggerMaps'];
}): ResolvableTriggerManifest[] =>
  triggers.map(
    ({
      universalIdentifier,
      isActive,
      instructions,
      conversation,
      ...trigger
    }) => ({
      universalIdentifier: resolveAgentTriggerUniversalIdentifier({
        applicationUniversalIdentifier,
        agentUniversalIdentifier,
        agentTriggerId: universalIdentifier,
        existingFlatTriggerMaps,
      }),
      isActive,
      agentUniversalIdentifier,
      targetSettings: { instructions, conversation },
      subject: `Agent ${name}`,
      definition:
        trigger.type === 'CRON'
          ? { type: 'CRON', settings: trigger.settings }
          : { type: 'EVENT', settings: trigger.settings },
    }),
  );

export const listResolvableTriggerManifests = ({
  manifest,
  applicationUniversalIdentifier,
  existingFlatTriggerMaps,
}: {
  manifest: Partial<Pick<Manifest, 'logicFunctions' | 'agents'>>;
  applicationUniversalIdentifier: string;
  existingFlatTriggerMaps: AllFlatEntityMaps['flatTriggerMaps'];
}): ResolvableTriggerManifest[] => [
  ...(manifest.logicFunctions ?? []).flatMap((logicFunctionManifest) =>
    listLogicFunctionTriggers({
      logicFunctionManifest,
      applicationUniversalIdentifier,
    }),
  ),
  ...(manifest.agents ?? []).flatMap((agentManifest) =>
    listAgentTriggers({
      agentManifest,
      applicationUniversalIdentifier,
      existingFlatTriggerMaps,
    }),
  ),
];
