import { isArray, isString } from '@sniptt/guards';
import {
  getAgentTriggerUniversalIdentifier,
  type Manifest,
} from 'twenty-shared/application';
import { isPlainObject } from 'twenty-shared/utils';

import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';

// A trigger synced before 2.78 is exported with the identifier the server derived for it, not the one its source declares
export const restoreDeclaredAgentTriggerIdentifiers = ({
  manifest,
  scannedFiles,
}: {
  manifest: Manifest;
  scannedFiles: ScannedSourceFile[];
}): Manifest => {
  const declaredIdentifierByDerivedIdentifier = new Map(
    scannedFiles.flatMap(
      ({ entityKey, universalIdentifier: agentUniversalIdentifier, config }) =>
        entityKey === 'agents' &&
        isString(agentUniversalIdentifier) &&
        isPlainObject(config) &&
        isArray(config.triggers)
          ? config.triggers
              .map((trigger: unknown) =>
                isPlainObject(trigger)
                  ? trigger.universalIdentifier
                  : undefined,
              )
              .filter(isString)
              .map(
                (agentTriggerId) =>
                  [
                    getAgentTriggerUniversalIdentifier({
                      applicationUniversalIdentifier:
                        manifest.application.universalIdentifier,
                      agentUniversalIdentifier,
                      agentTriggerId,
                    }),
                    agentTriggerId,
                  ] as const,
              )
          : [],
    ),
  );

  return {
    ...manifest,
    agents: (manifest.agents ?? []).map((agent) => ({
      ...agent,
      ...(isArray(agent.triggers) && {
        triggers: agent.triggers.map((trigger) => ({
          ...trigger,
          universalIdentifier:
            declaredIdentifierByDerivedIdentifier.get(
              trigger.universalIdentifier,
            ) ?? trigger.universalIdentifier,
        })),
      }),
    })),
  };
};
