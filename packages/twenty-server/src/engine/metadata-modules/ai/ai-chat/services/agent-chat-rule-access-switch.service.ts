import { Injectable, Logger } from '@nestjs/common';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { AgentChatParticipantToShareService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-participant-to-share.service';
import { AgentChatShareToParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-share-to-participant.service';
import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { AgentChatRoleWideAccessService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-role-wide-access.service';
import { AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { isWorkspaceMemberIndividualRole } from 'src/engine/permissions/workspace-member-individual-role/utils/is-workspace-member-individual-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentChatRuleAccessSwitchService {
  private readonly logger = new Logger(AgentChatRuleAccessSwitchService.name);

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly threadAccessService: AgentChatThreadAccessService,
    private readonly agentChatThreadRuleSyncService: AgentChatThreadRuleSyncService,
    private readonly agentChatRoleWideAccessService: AgentChatRoleWideAccessService,
    private readonly shareToParticipantService: AgentChatShareToParticipantService,
    private readonly participantToShareService: AgentChatParticipantToShareService,
  ) {}

  async switchToRules({
    workspaceId,
    isDryRun,
  }: {
    workspaceId: string;
    isDryRun: boolean;
  }): Promise<void> {
    if (isDryRun) {
      await this.agentChatRoleWideAccessService.revoke({
        workspaceId,
        isDryRun,
      });

      return;
    }

    await this.agentChatThreadRuleSyncService.writeRulesBeforeSwitch(
      workspaceId,
    );
    await this.agentChatRoleWideAccessService.revoke({ workspaceId, isDryRun });
    await this.setFlag({ workspaceId, value: true });

    const movedThreadCount =
      await this.shareToParticipantService.moveSharesToParticipants(
        workspaceId,
      );

    this.logger.log(
      `Workspace ${workspaceId}: moved the shares of ${movedThreadCount} chats to participants`,
    );
  }

  async switchToShares({
    workspaceId,
    isDryRun,
  }: {
    workspaceId: string;
    isDryRun: boolean;
  }): Promise<void> {
    if (!(await this.isReachedThroughRules(workspaceId))) {
      this.logger.log(
        `Workspace ${workspaceId}: chats are already reached through shares, skipping`,
      );

      return;
    }

    if (isDryRun) {
      await this.agentChatRoleWideAccessService.restore({
        workspaceId,
        isDryRun,
      });

      return;
    }

    await this.setFlag({ workspaceId, value: false });

    const restoredThreadCount =
      await this.participantToShareService.restoreShares(workspaceId);

    this.logger.log(
      `Workspace ${workspaceId}: restored the shares of ${restoredThreadCount} chats`,
    );

    await this.agentChatRoleWideAccessService.restore({
      workspaceId,
      isDryRun,
    });
    await this.agentChatThreadRuleSyncService.syncWorkspace(workspaceId);
  }

  private async isReachedThroughRules(workspaceId: string): Promise<boolean> {
    if (await this.threadAccessService.isRuleAccessEnabled(workspaceId)) {
      return true;
    }

    const { flatRoleMaps, flatRowLevelPermissionRuleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatRowLevelPermissionRuleMaps',
      ]);

    return Object.values(flatRowLevelPermissionRuleMaps.byUniversalIdentifier)
      .filter(isDefined)
      .some(
        ({ objectMetadataUniversalIdentifier, roleUniversalIdentifier }) => {
          const flatRole =
            flatRoleMaps.byUniversalIdentifier[roleUniversalIdentifier];

          return (
            objectMetadataUniversalIdentifier ===
              STANDARD_OBJECTS.agentChatThread.universalIdentifier &&
            isDefined(flatRole) &&
            isWorkspaceMemberIndividualRole(flatRole)
          );
        },
      );
  }

  private async setFlag({
    workspaceId,
    value,
  }: {
    workspaceId: string;
    value: boolean;
  }): Promise<void> {
    await this.featureFlagService.upsertWorkspaceFeatureFlag({
      workspaceId,
      featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
      value,
    });
  }
}
