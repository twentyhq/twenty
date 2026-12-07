import { Command } from 'nest-commander';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { AgentChatRuleAccessSwitchService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-rule-access-switch.service';

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
@Command({
  name: 'agent-chat:switch-to-rules',
  description:
    'Let members reach chats through access rules instead of record shares, on one workspace (-w), a batch (--workspace-count-limit, --start-from-workspace-id) or all workspaces. There is no way back',
})
export class SwitchAgentChatToRulesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly agentChatRuleAccessSwitchService: AgentChatRuleAccessSwitchService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options: { dryRun: isDryRun = false },
    index,
    total,
  }: RunOnWorkspaceArgs): Promise<void> {
    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Switching chats to access rules on workspace ${workspaceId} (${index + 1}/${total})`,
    );

    await this.agentChatRuleAccessSwitchService.switchToRules({
      workspaceId,
      isDryRun,
    });
  }
}
