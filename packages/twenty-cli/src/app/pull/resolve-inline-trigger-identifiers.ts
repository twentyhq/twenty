import { isArray, isString } from '@sniptt/guards';
import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isPlainObject } from 'twenty-shared/utils';

import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';

// The server derives the identifier of an inline agent trigger, and a standalone export names it by that.
// Older servers export it inline with its declared identifier, which then has to stay
export const resolveInlineTriggerIdentifiers = ({
  scannedFile,
  applicationUniversalIdentifier,
  standaloneTriggerIdentifiers,
}: {
  scannedFile: ScannedSourceFile;
  applicationUniversalIdentifier: string;
  standaloneTriggerIdentifiers: ReadonlySet<string>;
}): ScannedSourceFile => {
  const { config, universalIdentifier: agentUniversalIdentifier } = scannedFile;

  if (
    scannedFile.entityKey !== 'agents' ||
    !isString(agentUniversalIdentifier) ||
    !isPlainObject(config) ||
    !isArray(config.triggers)
  ) {
    return scannedFile;
  }

  return {
    ...scannedFile,
    config: {
      ...config,
      triggers: config.triggers.map((trigger: unknown) => {
        if (!isPlainObject(trigger) || !isString(trigger.universalIdentifier)) {
          return trigger;
        }

        const universalIdentifier = getAgentTriggerUniversalIdentifier({
          applicationUniversalIdentifier,
          agentUniversalIdentifier,
          agentTriggerId: trigger.universalIdentifier,
        });

        return standaloneTriggerIdentifiers.has(
          universalIdentifier.toLowerCase(),
        )
          ? { ...trigger, universalIdentifier }
          : trigger;
      }),
    },
  };
};
