import { Injectable } from '@nestjs/common';

import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { buildAgentChatThreadPrincipalObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-principal-object-records-permissions.util';
import { findAgentChatThreadAccessibleChannelIdsByUserWorkspaceId } from 'src/engine/permissions/agent-chat-thread-access/utils/find-agent-chat-thread-accessible-channel-ids-by-user-workspace-id.util';
import { type WorkspaceMemberIndividualRolePrincipal } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentChatThreadRulesService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async getRulesBuilder(workspaceId: string): Promise<{
    buildObjectsRecordsPermissions: (
      principal: WorkspaceMemberIndividualRolePrincipal,
    ) => ObjectRecordsPermissionsManifest[];
  }> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    if (!featureFlagsMap[FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED]) {
      return { buildObjectsRecordsPermissions: () => [] };
    }

    const {
      flatWorkspaceMemberMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatRolePermissionFlagMaps,
      flatAgentChatChannelMaps,
      flatAgentChatChannelRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatRolePermissionFlagMaps',
      'flatAgentChatChannelMaps',
      'flatAgentChatChannelRoleMaps',
    ]);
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
