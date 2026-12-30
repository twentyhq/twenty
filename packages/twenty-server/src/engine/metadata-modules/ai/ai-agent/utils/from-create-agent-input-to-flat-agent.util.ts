import { isNonEmptyString } from '@sniptt/guards';
import { type AgentHumanReview } from 'twenty-shared/ai';
import { computeMetadataNameFromLabel } from 'twenty-shared/metadata';
import {
  isDefined,
  trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties,
} from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type CreateAgentInput } from 'src/engine/metadata-modules/ai/ai-agent/dtos/create-agent.input';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';

type FromCreateAgentInputToFlatAgentArgs = {
  createAgentInput: CreateAgentInput;
  workspaceId: string;
  userWorkspaceId: string | undefined;
  creatorWorkspaceMemberId: string | undefined;
  flatApplication: Pick<FlatApplication, 'id' | 'universalIdentifier'>;
  flatRoleMaps: AllFlatEntityMaps['flatRoleMaps'];
};

const buildCreatorHumanReview = (
  creatorWorkspaceMemberId: string | undefined,
): AgentHumanReview | null =>
  isDefined(creatorWorkspaceMemberId)
    ? {
        reviewer: {
          type: 'WORKSPACE_MEMBER',
          workspaceMemberId: creatorWorkspaceMemberId,
        },
      }
    : null;

export const fromCreateAgentInputToFlatAgent = ({
  createAgentInput: rawCreateAgentInput,
  workspaceId,
  userWorkspaceId,
  creatorWorkspaceMemberId,
  flatApplication,
  flatRoleMaps,
}: FromCreateAgentInputToFlatAgentArgs): {
  flatAgentToCreate: FlatAgent;
  flatRoleTargetToCreate: FlatRoleTarget | null;
} => {
  const { roleId, ...createAgentInput } =
    trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
      rawCreateAgentInput,
      ['name', 'label', 'icon', 'description', 'prompt', 'modelId', 'roleId'],
    );

  const isPrivate = createAgentInput.isPrivate ?? false;

  const createdAt = new Date().toISOString();
  const agentId = v7();

  const flatAgentToCreate: FlatAgent = {
    id: agentId,
    name: isNonEmptyString(createAgentInput.name)
      ? createAgentInput.name
      : computeMetadataNameFromLabel({ label: createAgentInput.label }),
    label: createAgentInput.label,
    icon: createAgentInput.icon ?? null,
    avatarColor: createAgentInput.avatarColor ?? null,
    avatarShape: createAgentInput.avatarShape ?? null,
    avatarFace: createAgentInput.avatarFace ?? null,
    description: createAgentInput.description ?? null,
    prompt: createAgentInput.prompt,
    modelId: createAgentInput.modelId,
    responseFormat: createAgentInput.responseFormat ?? { type: 'text' },
    workspaceId,
    isSystem: false,
    isActive: true,
    overrides: null,
    universalIdentifier: v4(),
    applicationId: flatApplication.id,
    applicationUniversalIdentifier: flatApplication.universalIdentifier,
    modelConfiguration: createAgentInput.modelConfiguration ?? null,
    humanReview:
      createAgentInput.humanReview === undefined
        ? buildCreatorHumanReview(creatorWorkspaceMemberId)
        : createAgentInput.humanReview,
    triggers: [],
    isPrivate,
    createdByUserWorkspaceId: userWorkspaceId ?? null,
    navigationMenuItemIds: [],
    navigationMenuItemUniversalIdentifiers: [],
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
  };

  let flatRoleTargetToCreate: FlatRoleTarget | null = null;

  if (isDefined(roleId)) {
    const { roleUniversalIdentifier } =
      resolveEntityRelationUniversalIdentifiers({
        metadataName: 'roleTarget',
        foreignKeyValues: { roleId },
        flatEntityMaps: { flatRoleMaps },
      });

    flatRoleTargetToCreate = {
      id: v7(),
      roleId,
      roleUniversalIdentifier,
      isSystemSideEffect: false,
      userWorkspaceId: null,
      agentId,
      agentUniversalIdentifier: flatAgentToCreate.universalIdentifier,
      apiKeyId: null,
      webhookId: null,
      workflowId: null,
      webhookUniversalIdentifier: null,
      workflowUniversalIdentifier: null,
      targetApplicationId: null,
      targetApplicationUniversalIdentifier: null,
      createdAt,
      updatedAt: createdAt,
      universalIdentifier: v4(),
      workspaceId,
      applicationId: flatApplication.id,
      applicationUniversalIdentifier: flatApplication.universalIdentifier,
    };
  }

  return {
    flatAgentToCreate,
    flatRoleTargetToCreate,
  };
};
