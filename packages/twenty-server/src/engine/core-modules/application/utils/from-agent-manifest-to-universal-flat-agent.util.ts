import { type AgentManifest } from 'twenty-shared/application';

import { AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID } from 'twenty-shared/ai';
import { type ModelId } from 'src/engine/metadata-modules/ai/ai-models/types/model-id.type';
import { type UniversalFlatAgent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent.type';

export const fromAgentManifestToUniversalFlatAgent = ({
  agentManifest,
  applicationUniversalIdentifier,
  now,
}: {
  agentManifest: AgentManifest;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatAgent => {
  return {
    universalIdentifier: agentManifest.universalIdentifier,
    applicationUniversalIdentifier,
    name: agentManifest.name,
    label: agentManifest.label,
    icon: agentManifest.icon ?? null,
    avatarColor: agentManifest.avatarColor ?? null,
    avatarShape: agentManifest.avatarShape ?? null,
    avatarFace: agentManifest.avatarFace ?? null,
    description: agentManifest.description ?? null,
    prompt: agentManifest.prompt,
    modelId:
      (agentManifest.modelId as ModelId) ??
      AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID,
    responseFormat: agentManifest.responseFormat ?? { type: 'text' },
    modelConfiguration: agentManifest.modelConfiguration ?? null,
    humanReview: null,
    triggers: [],
    isSystem: agentManifest.isSystem ?? false,
    isActive: true,
    isPrivate: false,
    createdByUserWorkspaceId: null,
    overrides: null,
    navigationMenuItemUniversalIdentifiers: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
};
