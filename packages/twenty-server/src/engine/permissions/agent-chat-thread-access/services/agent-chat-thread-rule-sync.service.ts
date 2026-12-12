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
import { findAgentChatThreadAccessibleChannelIdsByApplicationId } from 'src/engine/permissions/agent-chat-thread-access/utils/find-agent-chat-thread-accessible-channel-ids-by-application-id.util';
import { findAgentChatThreadAccessibleChannelIdsByUserWorkspaceId } from 'src/engine/permissions/agent-chat-thread-access/utils/find-agent-chat-thread-accessible-channel-ids-by-user-workspace-id.util';
import { PrincipalBaseAccessRoleService } from 'src/engine/permissions/principal-base-access-role/services/principal-base-access-role.service';
import { buildPrincipalBaseAccessRoleObjectsRecordsPermissions } from 'src/engine/permissions/principal-base-access-role/utils/build-principal-base-access-role-objects-records-permissions.util';
import { getBaseAccessRolePrincipals } from 'src/engine/permissions/principal-base-access-role/utils/get-base-access-role-principals.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentChatThreadRuleSyncService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalBaseAccessRoleService: PrincipalBaseAccessRoleService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  async syncWorkspace(workspaceId: string): Promise<void> {
    await this.cacheLockService.withLock(
      () => this.syncExistingWorkspace(workspaceId),
      buildWorkspaceLockKey(workspaceId),
      WORKSPACE_LOCK_OPTIONS,
    );
  }

  private async syncExistingWorkspace(workspaceId: string): Promise<void> {
    const workspace = await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });

    if (!isDefined(workspace)) {
      return;
    }

    await this.writeRules(workspaceId);
  }

  private async writeRules(workspaceId: string): Promise<void> {
    const {
      flatWorkspaceMemberMaps,
      flatApplicationMaps,
      flatRoleTargetByApplicationIdMaps,
      flatObjectMetadataMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatRolePermissionFlagMaps,
      flatAgentChatChannelMaps,
      flatAgentChatChannelRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatApplicationMaps',
      'flatRoleTargetByApplicationIdMaps',
      'flatObjectMetadataMaps',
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
    const principals = getBaseAccessRolePrincipals({
      flatWorkspaceMemberMaps,
      flatApplicationMaps,
      flatRoleTargetByApplicationIdMaps,
    });
    const agentChatChannelIdsByApplicationId =
      findAgentChatThreadAccessibleChannelIdsByApplicationId({
        applicationIds: principals.flatMap((principal) =>
          principal.type === 'application' ? [principal.applicationId] : [],
        ),
        flatRoleTargetByApplicationIdMaps,
        flatRoleMaps,
        flatRolePermissionFlagMaps,
        flatAgentChatChannelMaps,
        flatAgentChatChannelRoleMaps,
      });

    await this.principalBaseAccessRoleService.syncPrincipalBaseAccessRoles({
      workspaceId,
      objectUniversalIdentifiers: AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS,
      principalBaseAccessRoles: principals.map((principal) => ({
        principal,
        recordsPermissions: {
          objects: buildPrincipalBaseAccessRoleObjectsRecordsPermissions({
            objectUniversalIdentifiers: AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS,
            flatObjectMetadataMaps,
            objectsRecordsPermissions:
              buildAgentChatThreadPrincipalObjectRecordsPermissions({
                principal,
                agentChatChannelIdsByUserWorkspaceId,
                agentChatChannelIdsByApplicationId,
                allAgentChatChannelIds,
              }),
          }),
        },
      })),
    });
  }
}
