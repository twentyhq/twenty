import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  buildWorkspaceLockKey,
  WORKSPACE_LOCK_OPTIONS,
} from 'src/engine/core-modules/workspace/constants/workspace-lock.constant';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/agent-chat-thread-access/constants/agent-chat-object-universal-identifiers.constant';
import { buildAgentChatThreadPrincipalObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-principal-object-records-permissions.util';
import { findAgentChatThreadAccessibleChannelIdsByUserWorkspaceId } from 'src/engine/permissions/agent-chat-thread-access/utils/find-agent-chat-thread-accessible-channel-ids-by-user-workspace-id.util';
import { isAgentChatRuleAccessEnabled } from 'src/engine/permissions/agent-chat-thread-access/utils/is-agent-chat-rule-access-enabled.util';
import { WorkspaceMemberIndividualRoleService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role.service';
import { buildIndividualRoleObjectsRecordsPermissions } from 'src/engine/permissions/workspace-member-individual-role/utils/build-individual-role-objects-records-permissions.util';
import { getWorkspaceMemberIndividualRolePrincipals } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-principals.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type SyncRulesArgs = {
  workspaceId: string;
  // TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
  isSwitchingToRules: boolean;
};

@Injectable()
export class AgentChatThreadRuleSyncService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMemberIndividualRoleService: WorkspaceMemberIndividualRoleService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  async syncWorkspace(workspaceId: string): Promise<void> {
    await this.syncWithLock({ workspaceId, isSwitchingToRules: false });
  }

  // TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
  async writeRulesBeforeSwitch(workspaceId: string): Promise<void> {
    await this.syncWithLock({ workspaceId, isSwitchingToRules: true });
  }

  private async syncWithLock({
    workspaceId,
    isSwitchingToRules,
  }: SyncRulesArgs): Promise<void> {
    await this.cacheLockService.withLock(
      () => this.syncExistingWorkspace({ workspaceId, isSwitchingToRules }),
      buildWorkspaceLockKey(workspaceId),
      WORKSPACE_LOCK_OPTIONS,
    );
  }

  private async syncExistingWorkspace({
    workspaceId,
    isSwitchingToRules,
  }: SyncRulesArgs): Promise<void> {
    const workspace = await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });

    if (!isDefined(workspace)) {
      return;
    }

    await this.writeOrRemoveRules({ workspaceId, isSwitchingToRules });
  }

  private async writeOrRemoveRules({
    workspaceId,
    isSwitchingToRules,
  }: SyncRulesArgs): Promise<void> {
    const {
      featureFlagsMap,
      flatWorkspaceMemberMaps,
      flatObjectMetadataMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatRolePermissionFlagMaps,
      flatAgentChatChannelMaps,
      flatAgentChatChannelRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'featureFlagsMap',
      'flatWorkspaceMemberMaps',
      'flatObjectMetadataMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatRolePermissionFlagMaps',
      'flatAgentChatChannelMaps',
      'flatAgentChatChannelRoleMaps',
    ]);

    const areRulesWritten =
      isSwitchingToRules || isAgentChatRuleAccessEnabled({ featureFlagsMap });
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

    await this.workspaceMemberIndividualRoleService.syncIndividualRoles({
      workspaceId,
      objectUniversalIdentifiers: AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS,
      individualRoles: getWorkspaceMemberIndividualRolePrincipals({
        flatWorkspaceMemberMaps,
      }).map((principal) => ({
        principal,
        recordsPermissions: {
          objects: areRulesWritten
            ? buildIndividualRoleObjectsRecordsPermissions({
                objectUniversalIdentifiers:
                  AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS,
                flatObjectMetadataMaps,
                objectsRecordsPermissions:
                  buildAgentChatThreadPrincipalObjectRecordsPermissions({
                    principal,
                    agentChatChannelIdsByUserWorkspaceId,
                    allAgentChatChannelIds,
                  }),
              })
            : [],
        },
      })),
    });
  }
}
