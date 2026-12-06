import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const CHAT_SHARE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  'b9336f9f-d10c-42c0-b7cd-40c94ae235ef';

const FORMER_EXPRESSION =
  'numberOfSelectedRecords == 1 and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

const EXPRESSION = `${FORMER_EXPRESSION} and not featureFlags.IS_AGENT_CHAT_RULE_ACCESS_ENABLED`;

@RegisteredWorkspaceCommand('2.69.0', 1796595146322)
@Command({
  name: 'upgrade:2-69:hide-chat-share-on-rule-access',
  description:
    'Hide the chat Share command in workspaces where chats are reached through access rules',
})
export class HideChatShareOnRuleAccessCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatCommandMenuItemMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatCommandMenuItemMaps',
      ]);
    const chatShareCommandMenuItem =
      flatCommandMenuItemMaps.byUniversalIdentifier[
        CHAT_SHARE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER
      ];

    if (
      chatShareCommandMenuItem?.conditionalAvailabilityExpression !==
      FORMER_EXPRESSION
    ) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: hiding the chat Share command when access rules are enabled`,
    );

    if (options.dryRun) {
      return;
    }

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          isSystemBuild: true,
          workspaceId,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          allFlatEntityOperationByMetadataName: {
            commandMenuItem: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [
                {
                  ...chatShareCommandMenuItem,
                  conditionalAvailabilityExpression: EXPRESSION,
                  updatedAt: new Date().toISOString(),
                },
              ],
            },
          },
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(validateAndBuildResult);
    }
  }
}
