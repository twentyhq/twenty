import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { ChannelVisibilityRuleSyncSchedulerService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync-scheduler.service';
import { isWorkspaceMemberIndividualRole } from 'src/engine/permissions/workspace-member-individual-role/utils/is-workspace-member-individual-role.util';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// Chat rules follow the roles a member holds, so their AI flag and channels
@Injectable()
export class AgentChatThreadAccessSyncListener {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly channelVisibilityRuleSyncSchedulerService: ChannelVisibilityRuleSyncSchedulerService,
  ) {}

  @OnEvent('metadata.roleTarget.created')
  @OnEvent('metadata.roleTarget.updated')
  @OnEvent('metadata.roleTarget.deleted')
  async handleRoleTargetEvent({
    workspaceId,
    events,
  }: MetadataEventBatch<'roleTarget'>): Promise<void> {
    const { flatRoleMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatRoleMaps'],
    );
    const isMemberRoleAssignmentChanged = events.some((event) => {
      const roleTarget =
        'after' in event.properties
          ? event.properties.after
          : event.properties.before;

      if (
        !('userWorkspaceId' in roleTarget) ||
        !('roleId' in roleTarget) ||
        !isString(roleTarget.roleId) ||
        !isDefined(roleTarget.userWorkspaceId)
      ) {
        return false;
      }

      const flatRole = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: roleTarget.roleId,
        flatEntityMaps: flatRoleMaps,
      });

      return !isDefined(flatRole) || !isWorkspaceMemberIndividualRole(flatRole);
    });

    if (isMemberRoleAssignmentChanged) {
      await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
        workspaceId,
      );
    }
  }

  @OnEvent('metadata.rolePermissionFlag.created')
  @OnEvent('metadata.rolePermissionFlag.deleted')
  async handleRolePermissionFlagEvent({
    workspaceId,
  }: Pick<MetadataEventBatch, 'workspaceId'>): Promise<void> {
    await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
      workspaceId,
    );
  }
}
