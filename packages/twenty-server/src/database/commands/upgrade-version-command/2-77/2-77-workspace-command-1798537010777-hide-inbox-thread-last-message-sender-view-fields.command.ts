import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildInboxThreadLastMessageSenderViewFieldsToHide } from 'src/database/commands/upgrade-version-command/2-77/utils/build-inbox-thread-last-message-sender-view-fields-to-hide.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.77.0', 1798537010777)
@Command({
  name: 'upgrade:2-77:hide-inbox-thread-last-message-sender-view-fields',
  description:
    'Hide the last message sender field in inbox thread views, now that the last message names its sender',
})
export class HideInboxThreadLastMessageSenderViewFieldsCommand extends ProvisionedWorkspaceCommandRunner {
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
    const { flatViewFieldMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatViewFieldMaps',
      ]);

    const viewFieldsToHide = buildInboxThreadLastMessageSenderViewFieldsToHide({
      flatViewFields: Object.values(
        flatViewFieldMaps.byUniversalIdentifier,
      ).filter(isDefined),
      now: new Date().toISOString(),
    });

    if (viewFieldsToHide.length === 0) {
      return;
    }

    const isDryRun = options.dryRun ?? false;

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: ${viewFieldsToHide.length} last message sender view field(s) to hide`,
    );

    if (isDryRun) {
      return;
    }

    const writerApplicationUniversalIdentifiers = new Set(
      viewFieldsToHide.map(
        ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
      ),
    );

    for (const writerApplicationUniversalIdentifier of writerApplicationUniversalIdentifiers) {
      const result =
        await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
          {
            isSystemBuild: true,
            workspaceId,
            applicationUniversalIdentifier: writerApplicationUniversalIdentifier,
            allFlatEntityOperationByMetadataName: {
              viewField: {
                flatEntityToCreate: [],
                flatEntityToDelete: [],
                flatEntityToUpdate: viewFieldsToHide.filter(
                  ({ applicationUniversalIdentifier }) =>
                    applicationUniversalIdentifier ===
                    writerApplicationUniversalIdentifier,
                ),
              },
            },
          },
        );

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(result);
      }
    }
  }
}
