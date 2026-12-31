import { type LogicFunctionTriggerManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatTriggerToTriggerManifestDefinition } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-trigger-to-trigger-manifest-definition.util';

export const fromFlatTriggerToLogicFunctionTriggerManifest = (
  options: Parameters<typeof fromFlatTriggerToTriggerManifestDefinition>[0],
): LogicFunctionTriggerManifest | undefined => {
  const { universalIdentifier, isActive } = options.flatTrigger;
  const definition = fromFlatTriggerToTriggerManifestDefinition(options);

  return isDefined(definition)
    ? {
        universalIdentifier,
        ...(!isActive && { isActive: false }),
        ...definition,
      }
    : undefined;
};
