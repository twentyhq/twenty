import { type AgentDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent.dto';
import { type FlatAgentWithRoleId } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';

export const fromFlatAgentWithRoleIdToAgentDto = (
  flatAgentWithRoleId: FlatAgentWithRoleId,
): AgentDTO => {
  const {
    applicationId,
    createdAt,
    description,
    icon,
    avatarColor,
    avatarShape,
    avatarFace,
    id,
    isActive,
    isPrivate,
    createdByUserWorkspaceId,
    isSystem,
    label,
    modelConfiguration,
    humanReview,
    modelId,
    name,
    prompt,
    responseFormat,
    universalIdentifier,
    updatedAt,
    workspaceId,
    roleId,
  } = resolveEffectiveAgent(flatAgentWithRoleId);

  return {
    createdAt: new Date(createdAt),
    description: description ?? undefined,
    id,
    isActive,
    isPrivate,
    createdByUserWorkspaceId,
    isSystem,
    label,
    modelConfiguration: modelConfiguration ?? undefined,
    humanReview: humanReview ?? undefined,
    modelId,
    name,
    prompt,
    responseFormat,
    universalIdentifier,
    updatedAt: new Date(updatedAt),
    workspaceId,
    applicationId: applicationId ?? undefined,
    icon: icon ?? undefined,
    avatarColor: avatarColor ?? undefined,
    avatarShape: avatarShape ?? undefined,
    avatarFace: avatarFace ?? undefined,
    roleId: roleId ?? undefined,
  };
};
