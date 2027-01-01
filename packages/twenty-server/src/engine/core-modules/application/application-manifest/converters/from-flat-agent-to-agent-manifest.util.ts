import { AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID } from 'twenty-shared/ai';
import { type AgentManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatAgent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent.type';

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
});
