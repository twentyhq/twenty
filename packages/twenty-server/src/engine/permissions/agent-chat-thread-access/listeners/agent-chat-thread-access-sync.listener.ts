import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { FeatureFlagKey } from 'twenty-shared/types';

import { WorkspaceMemberIndividualRoleSyncSchedulerService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role-sync-scheduler.service';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentChatThreadAccessSyncListener {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMemberIndividualRoleSyncSchedulerService: WorkspaceMemberIndividualRoleSyncSchedulerService,
  ) {}

  @OnEvent('metadata.roleTarget.created')
  @OnEvent('metadata.roleTarget.updated')
  @OnEvent('metadata.roleTarget.deleted')
  @OnEvent('metadata.role.updated')
  @OnEvent('metadata.role.deleted')
  @OnEvent('metadata.rolePermissionFlag.created')
  @OnEvent('metadata.rolePermissionFlag.updated')
  @OnEvent('metadata.rolePermissionFlag.deleted')
  @OnEvent('metadata.agentChatChannel.created')
  @OnEvent('metadata.agentChatChannel.deleted')
  @OnEvent('metadata.agentChatChannelRole.created')
  @OnEvent('metadata.agentChatChannelRole.updated')
  @OnEvent('metadata.agentChatChannelRole.deleted')
  async handleChatAccessChanged({
    workspaceId,
  }: Pick<MetadataEventBatch, 'workspaceId'>): Promise<void> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    if (featureFlagsMap[FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED]) {
      await this.workspaceMemberIndividualRoleSyncSchedulerService.scheduleSync(
        workspaceId,
      );
    }
  }
}
