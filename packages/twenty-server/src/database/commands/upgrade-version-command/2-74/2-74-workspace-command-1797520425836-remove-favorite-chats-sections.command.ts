import groupBy from 'lodash.groupby';
import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.74.0', 1797520425836)
@Command({
  name: 'upgrade:2-74:remove-favorite-chats-sections',
  description: 'Remove the retired Favorite chats sections from the sidebar',
})
export class RemoveFavoriteChatsSectionsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly migrationService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatNavigationMenuItemMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatNavigationMenuItemMaps',
      ]);

    const sections = Object.values(
      flatNavigationMenuItemMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        ({ type, builtInSectionKey }) =>
          type === NavigationMenuItemType.SECTION &&
          builtInSectionKey === 'aiChatFavorites',
      );

    if (!isNonEmptyArray(sections)) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: remove ${sections.length} Favorite chats sections`,
      );

      return;
    }

    const sectionsByApplication = groupBy(
      sections,
      ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
    );

    for (const [
      applicationUniversalIdentifier,
      flatEntityToDelete,
    ] of Object.entries(sectionsByApplication)) {
      const result = await this.removeSections({
        workspaceId,
        applicationUniversalIdentifier,
        flatEntityToDelete,
      });

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(result);
      }
    }
  }

  private removeSections({
    workspaceId,
    applicationUniversalIdentifier,
    flatEntityToDelete,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    flatEntityToDelete: FlatNavigationMenuItem[];
  }) {
    const migration = {
      workspaceId,
      applicationUniversalIdentifier,
      isSystemBuild: true,
      shouldDeferActions: false,
      allFlatEntityOperationByMetadataName: {
        navigationMenuItem: {
          flatEntityToDelete,
          flatEntityToCreate: [],
          flatEntityToUpdate: [],
        },
      },
    };

    if (
      applicationUniversalIdentifier ===
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
    ) {
      return this.migrationService.validateBuildAndRunLegacyWorkspaceMigration(
        migration,
      );
    }

    return this.migrationService.validateBuildAndRunWorkspaceMigration(
      migration,
    );
  }
}
