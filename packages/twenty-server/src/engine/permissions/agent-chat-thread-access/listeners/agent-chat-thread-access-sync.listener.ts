import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { isString } from '@sniptt/guards';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FEATURE_FLAG_DISABLED_EVENT } from 'src/engine/core-modules/feature-flag/constants/feature-flag-disabled-event.constant';
import { FEATURE_FLAG_ENABLED_EVENT } from 'src/engine/core-modules/feature-flag/constants/feature-flag-enabled-event.constant';
import { type FeatureFlagEnabledEvent } from 'src/engine/core-modules/feature-flag/types/feature-flag-enabled-event.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { ChannelVisibilityRuleSyncSchedulerService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync-scheduler.service';
import { isWorkspaceMemberIndividualRole } from 'src/engine/permissions/workspace-member-individual-role/utils/is-workspace-member-individual-role.util';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { type CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

// canAccessAllTools grants the AI permission flag to the whole role
const ROLE_CHAT_ACCESS_PROPERTIES = [
  'canAccessAllAgentChatChannels',
  'canAccessAllTools',
] as const;

const hasRoleChatAccess = (role: object): boolean =>
  ('canAccessAllAgentChatChannels' in role &&
    role.canAccessAllAgentChatChannels === true) ||
  ('canAccessAllTools' in role && role.canAccessAllTools === true);

const isRoleChatAccessChanged = (event: MetadataEvent): boolean => {
  switch (event.type) {
    case 'created':
      return hasRoleChatAccess(event.properties.after);
    case 'updated':
      return ROLE_CHAT_ACCESS_PROPERTIES.some(
        (property) => property in event.properties.diff,
      );
    case 'deleted':
      return hasRoleChatAccess(event.properties.before);
  }
};

// Chat rules follow a member's roles, their AI permission and the channels they open
@Injectable()
export class AgentChatThreadAccessSyncListener {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly channelVisibilityRuleSyncSchedulerService: ChannelVisibilityRuleSyncSchedulerService,
  ) {}

  @OnCustomBatchEvent(FEATURE_FLAG_ENABLED_EVENT)
  @OnCustomBatchEvent(FEATURE_FLAG_DISABLED_EVENT)
  async handleFeatureFlagToggled({
    workspaceId,
    events,
  }: CustomWorkspaceEventBatch<FeatureFlagEnabledEvent>): Promise<void> {
    if (
      isDefined(workspaceId) &&
      events.some(
        ({ key }) => key === FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
      )
    ) {
      await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
        workspaceId,
      );
    }
  }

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

    // The sync assigns individual roles itself, so skipping them keeps it from retriggering
    const assignsMemberARegularRole = (roleTarget: object): boolean => {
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
    };

    const isMemberRoleAssignmentChanged = events.some((event) => {
      switch (event.type) {
        case 'created':
          return assignsMemberARegularRole(event.properties.after);
        case 'updated':
          return (
            assignsMemberARegularRole(event.properties.before) ||
            assignsMemberARegularRole(event.properties.after)
          );
        case 'deleted':
          return assignsMemberARegularRole(event.properties.before);
      }
    });

    if (isMemberRoleAssignmentChanged) {
      await this.scheduleSyncIfEnabled(workspaceId);
    }
  }

  @OnEvent('metadata.role.created')
  @OnEvent('metadata.role.updated')
  @OnEvent('metadata.role.deleted')
  async handleRoleEvent({
    workspaceId,
    events,
  }: MetadataEventBatch<'role'>): Promise<void> {
    if (events.some(isRoleChatAccessChanged)) {
      await this.scheduleSyncIfEnabled(workspaceId);
    }
  }

  @OnEvent('metadata.rolePermissionFlag.created')
  @OnEvent('metadata.rolePermissionFlag.updated')
  @OnEvent('metadata.rolePermissionFlag.deleted')
  @OnEvent('metadata.agentChatChannel.created')
  @OnEvent('metadata.agentChatChannel.deleted')
  @OnEvent('metadata.agentChatChannelRole.created')
  @OnEvent('metadata.agentChatChannelRole.updated')
  @OnEvent('metadata.agentChatChannelRole.deleted')
  async handleChatAccessEvent({
    workspaceId,
  }: Pick<MetadataEventBatch, 'workspaceId'>): Promise<void> {
    await this.scheduleSyncIfEnabled(workspaceId);
  }

  private async scheduleSyncIfEnabled(workspaceId: string): Promise<void> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    if (!featureFlagsMap[FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED]) {
      return;
    }

    await this.channelVisibilityRuleSyncSchedulerService.scheduleSync(
      workspaceId,
    );
  }
}
