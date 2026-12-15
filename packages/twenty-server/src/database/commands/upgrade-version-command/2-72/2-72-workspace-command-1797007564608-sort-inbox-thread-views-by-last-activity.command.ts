import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildInboxThreadViewSortsToCreate } from 'src/database/commands/upgrade-version-command/2-72/utils/build-inbox-thread-view-sorts-to-create.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.72.0', 1797007564608)
@Command({
  name: 'upgrade:2-72:sort-inbox-thread-views-by-last-activity',
  description:
    'Sort existing inbox thread views that have no sort by last activity, most recent first',
})
export class SortInboxThreadViewsByLastActivityCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatViewMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatViewMaps',
        'flatFieldMetadataMaps',
      ]);

    const hasLastActivityField = isDefined(
      flatFieldMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.agentChatThread.fields.lastActivityAt
          .universalIdentifier
      ],
    );

    if (!hasLastActivityField) {
      return;
    }

    const { twentyStandardFlatApplication, workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const viewSortsToCreate = buildInboxThreadViewSortsToCreate({
      flatViews: Object.values(flatViewMaps.byUniversalIdentifier).filter(
        isDefined,
      ),
      twentyStandardApplicationUniversalIdentifier:
        twentyStandardFlatApplication.universalIdentifier,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      now: new Date().toISOString(),
    });

    if (viewSortsToCreate.length === 0) {
      return;
    }

    const isDryRun = options.dryRun ?? false;

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: ${viewSortsToCreate.length} inbox thread view(s) to sort by last activity`,
    );

    if (isDryRun) {
      return;
    }

    const writerApplicationUniversalIdentifiers = new Set(
      viewSortsToCreate.map(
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
              viewSort: {
                flatEntityToCreate: viewSortsToCreate.filter(
                  ({ applicationUniversalIdentifier }) =>
                    applicationUniversalIdentifier ===
                    writerApplicationUniversalIdentifier,
                ),
                flatEntityToDelete: [],
                flatEntityToUpdate: [],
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
