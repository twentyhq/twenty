import { Injectable } from '@nestjs/common';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/agent-chat-thread-access/constants/agent-chat-thread-child-object-universal-identifiers.constant';
import { buildAgentChatThreadPrincipalObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-principal-object-records-permissions.util';
import { findAgentChatThreadAccessibleChannelIdsByUserWorkspaceId } from 'src/engine/permissions/agent-chat-thread-access/utils/find-agent-chat-thread-accessible-channel-ids-by-user-workspace-id.util';
import { WorkspaceMemberIndividualRoleService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role.service';
import { type WorkspaceMemberIndividualRoleRules } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const AGENT_CHAT_THREAD_OBJECT_UNIVERSAL_IDENTIFIERS = [
  STANDARD_OBJECTS.agentChatThread.universalIdentifier,
  STANDARD_OBJECTS.agentChatThreadParticipant.universalIdentifier,
  ...AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
];

@Injectable()
export class AgentChatThreadRuleSyncService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMemberIndividualRoleService: WorkspaceMemberIndividualRoleService,
  ) {}

  async syncWorkspace(workspaceId: string): Promise<void> {
    await this.workspaceMemberIndividualRoleService.syncIndividualRoles({
      workspaceId,
      objectUniversalIdentifiers:
        AGENT_CHAT_THREAD_OBJECT_UNIVERSAL_IDENTIFIERS,
      findRules: () => this.findRules(workspaceId),
    });
  }

  private async findRules(
    workspaceId: string,
  ): Promise<WorkspaceMemberIndividualRoleRules | undefined> {
    const {
      featureFlagsMap,
      flatWorkspaceMemberMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatRolePermissionFlagMaps,
      flatAgentChatChannelMaps,
      flatAgentChatChannelRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'featureFlagsMap',
      'flatWorkspaceMemberMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatRolePermissionFlagMaps',
      'flatAgentChatChannelMaps',
      'flatAgentChatChannelRoleMaps',
    ]);

    if (!featureFlagsMap[FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED]) {
      return undefined;
    }

    const agentChatChannelIdsByUserWorkspaceId =
      findAgentChatThreadAccessibleChannelIdsByUserWorkspaceId({
        userWorkspaceIds: Object.keys(
          flatWorkspaceMemberMaps.idByUserWorkspaceId,
        ),
        flatRoleMaps,
        flatRoleTargetMaps,
        flatRolePermissionFlagMaps,
        flatAgentChatChannelMaps,
        flatAgentChatChannelRoleMaps,
      });
    const allAgentChatChannelIds = Object.values(
      flatAgentChatChannelMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .map(({ id }) => id);

    return {
      buildObjectsRecordsPermissions: (principal) =>
        buildAgentChatThreadPrincipalObjectRecordsPermissions({
          principal,
          agentChatChannelIdsByUserWorkspaceId,
          allAgentChatChannelIds,
        }),
    };
  }
}
