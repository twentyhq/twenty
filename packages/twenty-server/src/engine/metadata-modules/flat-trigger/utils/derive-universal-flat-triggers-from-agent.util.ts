import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import { type FlatTriggerDerivationLookup } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-derivation-lookup.type';
import { deriveUniversalTriggerSettings } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-settings.util';
import { type UniversalFlatAgent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent.type';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

export const deriveUniversalFlatTriggersFromAgent = ({
  universalFlatAgent: {
    universalIdentifier: agentUniversalIdentifier,
    applicationUniversalIdentifier,
    triggers,
    createdAt,
    updatedAt,
  },
  lookup,
}: {
  universalFlatAgent: Pick<
    UniversalFlatAgent,
    | 'universalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'triggers'
    | 'createdAt'
    | 'updatedAt'
  >;
  lookup: FlatTriggerDerivationLookup;
}): UniversalFlatTrigger[] =>
  triggers.flatMap((agentTrigger) => {
    const universalSettings = deriveUniversalTriggerSettings({
      legacyTrigger: agentTrigger,
      applicationUniversalIdentifier,
      lookup,
    });

    if (!isDefined(universalSettings)) {
      return [];
    }

    const { id, type, isActive, instructions, conversation } = agentTrigger;

    return [
      {
        universalIdentifier: getAgentTriggerUniversalIdentifier({
          applicationUniversalIdentifier,
          agentUniversalIdentifier,
          agentTriggerId: id,
        }),
        applicationUniversalIdentifier,
        type,
        universalSettings,
        isActive,
        logicFunctionUniversalIdentifier: null,
        agentUniversalIdentifier,
        workflowUniversalIdentifier: null,
        ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
        targetSettings: {
          instructions,
          ...(isDefined(conversation) && { conversation }),
        },
        createdAt,
        updatedAt,
      },
    ];
  });
