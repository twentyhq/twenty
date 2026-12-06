import { Command, Option } from 'nest-commander';

import {
  ProvisionedWorkspaceCommandRunner,
  type ProvisionedWorkspaceCommandOptions,
} from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { AgentChatRuleAccessSwitchService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-rule-access-switch.service';

type SwitchAgentChatAccessCommandOptions =
  ProvisionedWorkspaceCommandOptions & {
    to: 'rules' | 'shares';
  };

@Command({
  name: 'agent-chat:switch-access',
  description:
    'Switch how members reach chats, to access rules or back to record shares, on one workspace (-w), a batch (--workspace-count-limit, --start-from-workspace-id) or all workspaces',
})
export class SwitchAgentChatAccessCommand extends ProvisionedWorkspaceCommandRunner<SwitchAgentChatAccessCommandOptions> {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly agentChatRuleAccessSwitchService: AgentChatRuleAccessSwitchService,
  ) {
    super(workspaceIteratorService);
  }

  @Option({
    flags: '--to <access>',
    description: 'What members reach chats through: rules or shares',
    required: true,
  })
  parseTo(value: string): 'rules' | 'shares' {
    if (value !== 'rules' && value !== 'shares') {
      throw new Error(`--to must be "rules" or "shares", got ${value}`);
    }

    return value;
  }

  override async runOnWorkspace({
    workspaceId,
    options: { to, dryRun: isDryRun = false },
    index,
    total,
  }: RunOnWorkspaceArgs<SwitchAgentChatAccessCommandOptions>): Promise<void> {
    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Switching chat access to ${to} on workspace ${workspaceId} (${index + 1}/${total})`,
    );

    if (to === 'rules') {
      await this.agentChatRuleAccessSwitchService.switchToRules({
        workspaceId,
        isDryRun,
      });

      return;
    }

    await this.agentChatRuleAccessSwitchService.switchToShares({
      workspaceId,
      isDryRun,
    });
  }
}
