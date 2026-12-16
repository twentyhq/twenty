import groupBy from 'lodash.groupby';
import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildCommandMenuItemLabelWithoutGoToUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-command-menu-item-label-without-go-to-updates.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.72.0', 1796733558000)
@Command({
  name: 'upgrade:2-72:remove-go-to-prefix-from-command-menu-item-labels',
  description:
    'Drop the "Go to" prefix from the standard and object navigation command menu item labels in existing workspaces',
})
export class RemoveGoToPrefixFromCommandMenuItemLabelsCommand extends ProvisionedWorkspaceCommandRunner {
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

    const commandMenuItemsToUpdate =
      buildCommandMenuItemLabelWithoutGoToUpdates({
        commandMenuItems: Object.values(
          flatCommandMenuItemMaps.byUniversalIdentifier,
        ).filter(isDefined),
        now: new Date().toISOString(),
      });

    if (!isNonEmptyArray(commandMenuItemsToUpdate)) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: removing the Go to prefix from ${commandMenuItemsToUpdate.length} command menu item label(s)`,
    );

    if (options.dryRun) {
      return;
    }

    const commandMenuItemsToUpdateByApplication = groupBy(
      commandMenuItemsToUpdate,
      ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
    );

    for (const [
      applicationUniversalIdentifier,
      applicationCommandMenuItemsToUpdate,
    ] of Object.entries(commandMenuItemsToUpdateByApplication)) {
      const validateAndBuildResult =
        await this.updateApplicationCommandMenuItems({
          workspaceId,
          applicationUniversalIdentifier,
          commandMenuItemsToUpdate: applicationCommandMenuItemsToUpdate,
        });

      if (validateAndBuildResult.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(validateAndBuildResult);
      }
    }
  }

  private async updateApplicationCommandMenuItems({
    workspaceId,
    applicationUniversalIdentifier,
    commandMenuItemsToUpdate,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    commandMenuItemsToUpdate: FlatCommandMenuItem[];
  }) {
    const migration = {
      shouldDeferActions: false,
      isSystemBuild: true,
      workspaceId,
      applicationUniversalIdentifier,
      allFlatEntityOperationByMetadataName: {
        commandMenuItem: {
          flatEntityToCreate: [],
          flatEntityToDelete: [],
          flatEntityToUpdate: commandMenuItemsToUpdate,
        },
      },
    };

    if (
      applicationUniversalIdentifier ===
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
    ) {
      return this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        migration,
      );
    }

    return this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
      migration,
    );
  }
}
