import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { parseConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';
import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const UNSUBSCRIBE_FROM_AI_CHAT_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  '31dbf857-d442-447a-be76-e4eb8ef34fcf';

const FORMER_UNSUBSCRIBE_EXPRESSION =
  'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", true) and noneEquals(selectedRecords, "inboxStatus.isAssignedToMe", true) and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

const UNSUBSCRIBE_EXPRESSION =
  'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", true) and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

const parseCommandMenuItemRule = (expression: string) => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName: 'commandMenuItem',
  });

  return parseResult.isValid ? parseResult.node : null;
};

@RegisteredWorkspaceCommand('2.73.0', 1796918284521)
@Command({
  name: 'upgrade:2-73:offer-chat-unsubscribe-to-assignee',
  description:
    'Offer the Unsubscribe chat command on chats assigned to the member in existing workspaces, as unsubscribing now unassigns them',
})
export class OfferChatUnsubscribeToAssigneeCommand extends ProvisionedWorkspaceCommandRunner {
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

    const unsubscribeCommandMenuItem =
      flatCommandMenuItemMaps.byUniversalIdentifier[
        UNSUBSCRIBE_FROM_AI_CHAT_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER
      ];

    if (
      !isDefined(unsubscribeCommandMenuItem) ||
      unsubscribeCommandMenuItem.applicationUniversalIdentifier !==
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
      unsubscribeCommandMenuItem.conditionalAvailabilityExpression !==
        FORMER_UNSUBSCRIBE_EXPRESSION ||
      !fastDeepEqual(
        unsubscribeCommandMenuItem.conditionalAvailability,
        parseCommandMenuItemRule(FORMER_UNSUBSCRIBE_EXPRESSION),
      )
    ) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: offering the Unsubscribe chat command to assignees`,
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
                  ...unsubscribeCommandMenuItem,
                  conditionalAvailabilityExpression: UNSUBSCRIBE_EXPRESSION,
                  conditionalAvailability: parseCommandMenuItemRule(
                    UNSUBSCRIBE_EXPRESSION,
                  ),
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
