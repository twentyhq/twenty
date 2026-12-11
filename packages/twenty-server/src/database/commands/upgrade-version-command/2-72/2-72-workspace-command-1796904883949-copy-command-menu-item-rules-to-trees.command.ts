import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { computeCommandMenuItemWithCopiedConditionalRules } from 'src/database/commands/upgrade-version-command/2-72/utils/compute-command-menu-item-with-copied-conditional-rules.util';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

// Nothing is emptied: a workspace whose flag is turned off again reads its legacy expressions as before
@RegisteredWorkspaceCommand('2.72.0', 1796904883949)
@Command({
  name: 'upgrade:2-72:copy-command-menu-item-rules-to-trees',
  description:
    'Copy the availability and pinning rules of command menu items from their text form into their tree form, then make the workspace read the trees only',
})
export class CopyCommandMenuItemRulesToTreesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly featureFlagService: FeatureFlagService,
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

    const now = new Date().toISOString();

    const computedCommandMenuItems = Object.values(
      flatCommandMenuItemMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .map((flatCommandMenuItem) => ({
        universalIdentifier: flatCommandMenuItem.universalIdentifier,
        ...computeCommandMenuItemWithCopiedConditionalRules({
          flatCommandMenuItem,
          now,
        }),
      }));

    for (const {
      universalIdentifier,
      unreadableRuleMessages,
    } of computedCommandMenuItems) {
      for (const unreadableRuleMessage of unreadableRuleMessages) {
        this.logger.warn(
          `Workspace ${workspaceId}: a rule of command menu item ${universalIdentifier} could not be read and is left as it is (${unreadableRuleMessage})`,
        );
      }
    }

    const commandMenuItemsToUpdate = computedCommandMenuItems
      .map(({ commandMenuItemToUpdate }) => commandMenuItemToUpdate)
      .filter(isDefined);

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: copying the rules of ${commandMenuItemsToUpdate.length} command menu item(s) into trees`,
    );

    if (options.dryRun) {
      return;
    }

    if (isNonEmptyArray(commandMenuItemsToUpdate)) {
      await this.updateCommandMenuItemsOrThrow({
        workspaceId,
        commandMenuItemsToUpdate,
      });
    }

    const hasUnreadableRule = computedCommandMenuItems.some(
      ({ unreadableRuleMessages }) => isNonEmptyArray(unreadableRuleMessages),
    );

    if (hasUnreadableRule) {
      this.logger.warn(
        `Workspace ${workspaceId}: ${FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED} stays off because a rule could not be read`,
      );

      return;
    }

    await this.featureFlagService.upsertWorkspaceFeatureFlag({
      workspaceId,
      featureFlag:
        FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED,
      value: true,
    });
  }

  private async updateCommandMenuItemsOrThrow({
    workspaceId,
    commandMenuItemsToUpdate,
  }: {
    workspaceId: string;
    commandMenuItemsToUpdate: FlatCommandMenuItem[];
  }): Promise<void> {
    const applicationUniversalIdentifiers = [
      ...new Set(
        commandMenuItemsToUpdate.map(
          (commandMenuItem) => commandMenuItem.applicationUniversalIdentifier,
        ),
      ),
    ];

    for (const applicationUniversalIdentifier of applicationUniversalIdentifiers) {
      const migrationArgs = {
        shouldDeferActions: false,
        workspaceId,
        isSystemBuild: true,
        applicationUniversalIdentifier,
        allFlatEntityOperationByMetadataName: {
          commandMenuItem: {
            flatEntityToCreate: [],
            flatEntityToDelete: [],
            flatEntityToUpdate: commandMenuItemsToUpdate.filter(
              (commandMenuItem) =>
                commandMenuItem.applicationUniversalIdentifier ===
                applicationUniversalIdentifier,
            ),
          },
        },
      };

      const result = await this.validateBuildAndRunMigration(migrationArgs);

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(result);
      }
    }
  }

  private validateBuildAndRunMigration(
    migrationArgs: Parameters<
      WorkspaceMigrationValidateBuildAndRunService['validateBuildAndRunWorkspaceMigration']
    >[0],
  ) {
    if (
      migrationArgs.applicationUniversalIdentifier ===
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
    ) {
      return this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        migrationArgs,
      );
    }

    return this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
      migrationArgs,
    );
  }
}
