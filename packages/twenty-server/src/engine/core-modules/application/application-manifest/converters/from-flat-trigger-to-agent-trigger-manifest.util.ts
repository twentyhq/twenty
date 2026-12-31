import { type AgentTriggerManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatTriggerToTriggerManifestDefinition } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-trigger-to-trigger-manifest-definition.util';

export const fromFlatTriggerToAgentTriggerManifest = (
  options: Parameters<typeof fromFlatTriggerToTriggerManifestDefinition>[0],
): AgentTriggerManifest | undefined => {
  const { universalIdentifier, isActive, targetSettings } = options.flatTrigger;
  const definition = fromFlatTriggerToTriggerManifestDefinition(options);

  // Only a logic function can answer a route
  if (!isDefined(definition) || definition.type === 'ROUTE') {
    return undefined;
  }

  return {
    universalIdentifier,
    ...(!isActive && { isActive: false }),
    ...(isDefined(targetSettings?.instructions) && {
      instructions: targetSettings.instructions,
    }),
    ...(isDefined(targetSettings) &&
      'conversation' in targetSettings &&
      isDefined(targetSettings.conversation) && {
        conversation: targetSettings.conversation,
      }),
    ...definition,
  };
};
