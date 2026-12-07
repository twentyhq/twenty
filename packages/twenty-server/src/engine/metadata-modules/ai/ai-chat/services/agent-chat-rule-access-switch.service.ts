import { Injectable, Logger } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { AgentChatRecordTargetsPathService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-record-targets-path.service';
import { AgentChatShareCommandVisibilityService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-share-command-visibility.service';
import { AgentChatShareToParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-share-to-participant.service';
import { AgentChatRoleWideAccessService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-role-wide-access.service';
import { AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
@Injectable()
export class AgentChatRuleAccessSwitchService {
  private readonly logger = new Logger(AgentChatRuleAccessSwitchService.name);

  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly recordTargetsPathService: AgentChatRecordTargetsPathService,
    private readonly shareCommandVisibilityService: AgentChatShareCommandVisibilityService,
    private readonly agentChatThreadRuleSyncService: AgentChatThreadRuleSyncService,
    private readonly agentChatRoleWideAccessService: AgentChatRoleWideAccessService,
    private readonly shareToParticipantService: AgentChatShareToParticipantService,
  ) {}

  async switchToRules({
    workspaceId,
    isDryRun,
  }: {
    workspaceId: string;
    isDryRun: boolean;
  }): Promise<void> {
    await this.recordTargetsPathService.addMissingPathOrThrow({
      workspaceId,
      isDryRun,
    });
    await this.shareCommandVisibilityService.hideOnRuleAccessOrThrow({
      workspaceId,
      isDryRun,
    });

    if (isDryRun) {
      await this.agentChatRoleWideAccessService.revokeOrThrow({
        workspaceId,
        isDryRun,
      });

      return;
    }

    await this.agentChatThreadRuleSyncService.writeRulesBeforeSwitch(
      workspaceId,
    );
    await this.agentChatRoleWideAccessService.revokeOrThrow({
      workspaceId,
      isDryRun,
    });
    await this.featureFlagService.upsertWorkspaceFeatureFlag({
      workspaceId,
      featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
      value: true,
    });
    await this.agentChatThreadRuleSyncService.syncWorkspace(workspaceId);

    const movedThreadCount =
      await this.shareToParticipantService.moveSharesToParticipants(
        workspaceId,
      );

    this.logger.log(
      `Workspace ${workspaceId}: moved the shares of ${movedThreadCount} chats to participants`,
    );
  }
}
