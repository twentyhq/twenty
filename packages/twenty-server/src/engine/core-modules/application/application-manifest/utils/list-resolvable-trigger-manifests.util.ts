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

const listInlineLogicFunctionTriggers = ({
  logicFunctionManifest: {
    universalIdentifier: logicFunctionUniversalIdentifier,
    name,
    cronTriggerSettings,
    eventTriggerSettings,
    databaseEventTriggerSettings,
    httpRouteTriggerSettings,
  },
  applicationUniversalIdentifier,
}: {
  logicFunctionManifest: LogicFunctionManifest;
  applicationUniversalIdentifier: string;
}): ResolvableTriggerManifest[] => {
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
    subject: `Logic function ${name ?? logicFunctionUniversalIdentifier}`,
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
  ];
};

const listInlineAgentTriggers = ({
  agentManifest: {
    universalIdentifier: agentUniversalIdentifier,
    name,
    triggers = [],
  },
  applicationUniversalIdentifier,
}: {
  agentManifest: AgentManifest;
  applicationUniversalIdentifier: string;
}): ResolvableTriggerManifest[] =>
  triggers.map(
    ({
      universalIdentifier,
      isActive,
      instructions,
      conversation,
      ...trigger
    }) => ({
      universalIdentifier: getAgentTriggerUniversalIdentifier({
        applicationUniversalIdentifier,
        agentUniversalIdentifier,
        agentTriggerId: universalIdentifier,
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

// Inline declarations keep the identifiers their trigger rows were first created with
export const listResolvableTriggerManifests = ({
  manifest,
  applicationUniversalIdentifier,
}: {
  manifest: Partial<Pick<Manifest, 'logicFunctions' | 'agents' | 'triggers'>>;
  applicationUniversalIdentifier: string;
}): ResolvableTriggerManifest[] => [
  ...(manifest.logicFunctions ?? []).flatMap((logicFunctionManifest) =>
    listInlineLogicFunctionTriggers({
      logicFunctionManifest,
      applicationUniversalIdentifier,
    }),
  ),
  ...(manifest.agents ?? []).flatMap((agentManifest) =>
    listInlineAgentTriggers({ agentManifest, applicationUniversalIdentifier }),
  ),
  ...(manifest.triggers ?? []).map((triggerManifest) => ({
    ...triggerManifest,
    subject: `Trigger ${triggerManifest.universalIdentifier}`,
    definition: triggerManifest,
  })),
];
