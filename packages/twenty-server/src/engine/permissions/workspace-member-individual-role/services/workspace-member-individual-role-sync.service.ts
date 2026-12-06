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
import { AgentChatThreadRulesService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rules.service';
import { ChannelVisibilityRulesService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rules.service';
import { WorkspaceMemberIndividualRoleService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role.service';
import { type WorkspaceMemberIndividualRolePrincipal } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class WorkspaceMemberIndividualRoleSyncService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMemberIndividualRoleService: WorkspaceMemberIndividualRoleService,
    private readonly channelVisibilityRulesService: ChannelVisibilityRulesService,
    private readonly agentChatThreadRulesService: AgentChatThreadRulesService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  async syncWorkspace(workspaceId: string): Promise<void> {
    await this.cacheLockService.withLock(
      () => this.syncWorkspaceWithLock(workspaceId),
      buildWorkspaceLockKey(workspaceId),
      WORKSPACE_LOCK_OPTIONS,
    );
  }

  private async syncWorkspaceWithLock(workspaceId: string): Promise<void> {
    const workspace = await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });

    if (!isDefined(workspace)) {
      return;
    }

    await this.writeIndividualRoles(workspaceId);
    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'rolesPermissions',
    ]);
  }

  private async writeIndividualRoles(workspaceId: string): Promise<void> {
    const { flatWorkspaceMemberMaps, flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
        'flatObjectMetadataMaps',
      ]);

    const principals: WorkspaceMemberIndividualRolePrincipal[] = [
      ...Object.keys(flatWorkspaceMemberMaps.idByUserWorkspaceId).map(
        (userWorkspaceId) => ({
          type: 'userWorkspace' as const,
          userWorkspaceId,
        }),
      ),
      // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
      { type: 'apiKeys' as const },
    ];

    const channelVisibilityRules =
      await this.channelVisibilityRulesService.getRulesBuilder(workspaceId);
    const agentChatThreadRules =
      await this.agentChatThreadRulesService.getRulesBuilder(workspaceId);

    await this.workspaceMemberIndividualRoleService.syncIndividualRoles({
      workspaceId,
      individualRoles: principals.map((principal) => ({
        principal,
        recordsPermissions: {
          objects: [
            ...channelVisibilityRules.buildObjectsRecordsPermissions(principal),
            ...agentChatThreadRules.buildObjectsRecordsPermissions(principal),
          ]
            .filter(({ objectUniversalIdentifier }) =>
              isDefined(
                flatObjectMetadataMaps.byUniversalIdentifier[
                  objectUniversalIdentifier
                ],
              ),
            )
            .map((objectRecordsPermissions) => ({
              ...objectRecordsPermissions,
              canReadAllRecords: false,
              canCreateAllRecords: false,
              canUpdateAllRecords: false,
              canSoftDeleteAllRecords: false,
              canDestroyAllRecords: false,
            })),
        },
        unreadableNestedFields: channelVisibilityRules.unreadableNestedFields,
      })),
    });
  }
}
