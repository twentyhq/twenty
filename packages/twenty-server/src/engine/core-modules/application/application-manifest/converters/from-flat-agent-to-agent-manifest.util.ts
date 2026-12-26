import { AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID } from 'twenty-shared/ai';
import {
  type AgentManifest,
  type AgentTrigger,
  type AgentTriggerManifest,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type UniversalFlatAgent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent.type';

const fromAgentTriggerToAgentTriggerManifest = ({
  id,
  isActive,
  instructions,
  conversation,
  ...trigger
}: AgentTrigger): AgentTriggerManifest => {
  const options = {
    universalIdentifier: id,
    ...(isActive ? {} : { isActive }),
    ...(isDefined(instructions) ? { instructions } : {}),
    ...(isDefined(conversation) ? { conversation } : {}),
  };

  if (trigger.type !== 'APP_EVENT') {
    return { ...options, ...trigger };
  }

  return {
    ...options,
    type: 'EVENT',
    settings: {
      on: 'appEvent',
      eventUniversalIdentifier: trigger.settings.eventUniversalIdentifier,
    },
  };
};

export const fromFlatAgentToAgentManifest = ({
  flatAgent,
  roleUniversalIdentifier,
}: {
  flatAgent: Pick<
    UniversalFlatAgent,
    | 'universalIdentifier'
    | 'name'
    | 'label'
    | 'icon'
    | 'avatarColor'
    | 'avatarShape'
    | 'avatarFace'
    | 'description'
    | 'prompt'
    | 'modelId'
    | 'responseFormat'
    | 'modelConfiguration'
    | 'isSystem'
    | 'triggers'
  >;
  roleUniversalIdentifier?: string;
}): AgentManifest => ({
  universalIdentifier: flatAgent.universalIdentifier,
  name: flatAgent.name,
  label: flatAgent.label,
  ...(isDefined(flatAgent.icon) ? { icon: flatAgent.icon } : {}),
  ...(isDefined(flatAgent.avatarColor)
    ? { avatarColor: flatAgent.avatarColor }
    : {}),
  ...(isDefined(flatAgent.avatarShape)
    ? { avatarShape: flatAgent.avatarShape }
    : {}),
  ...(isDefined(flatAgent.avatarFace)
    ? { avatarFace: flatAgent.avatarFace }
    : {}),
  ...(isDefined(flatAgent.description)
    ? { description: flatAgent.description }
    : {}),
  prompt: flatAgent.prompt,
  ...(flatAgent.modelId === AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID
    ? {}
    : { modelId: flatAgent.modelId }),
  ...(isDefined(flatAgent.responseFormat)
    ? { responseFormat: flatAgent.responseFormat }
    : {}),
  ...(isDefined(flatAgent.modelConfiguration)
    ? { modelConfiguration: flatAgent.modelConfiguration }
    : {}),
  ...(flatAgent.isSystem ? { isSystem: true } : {}),
  ...(isDefined(roleUniversalIdentifier) ? { roleUniversalIdentifier } : {}),
  ...(isNonEmptyArray(flatAgent.triggers)
    ? {
        triggers: flatAgent.triggers.map(
          fromAgentTriggerToAgentTriggerManifest,
        ),
      }
    : {}),
});
