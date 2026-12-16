import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { splitViewFieldPositionUpdates } from 'src/database/commands/upgrade-version-command/2-25/utils/split-view-field-position-updates.util';
import { buildViewFieldsAlignedToStandardPositions } from 'src/database/commands/upgrade-version-command/2-40/utils/build-view-fields-aligned-to-standard-positions.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const ALL_CALLS_VIEW_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.call.views.allCalls.universalIdentifier;

@RegisteredWorkspaceCommand('2.73.0', 1797355962667)
@Command({
  name: 'upgrade:2-73:move-call-started-at-next-to-title',
  description:
    'Move the Started at column of the all calls view next to the title, as in the standard layout',
})
export class MoveCallStartedAtNextToTitleCommand extends ProvisionedWorkspaceCommandRunner {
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
    const isDryRun = options.dryRun ?? false;

    const { flatViewMaps, flatViewFieldMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatViewMaps',
        'flatViewFieldMaps',
      ]);

    const existingView =
      flatViewMaps.byUniversalIdentifier[ALL_CALLS_VIEW_UNIVERSAL_IDENTIFIER];

    if (!isDefined(existingView)) {
      this.logger.log(
        `All calls view does not exist for workspace ${workspaceId}, skipping`,
      );

      return;
    }

    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { allFlatEntityMaps: standardAllFlatEntityMaps } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: new Date().toISOString(),
        workspaceId,
        twentyStandardApplicationId: twentyStandardFlatApplication.id,
      });

    const viewFieldsToUpdate = buildViewFieldsAlignedToStandardPositions({
      existingView,
      flatViewFieldMaps,
      standardFlatViewFieldMaps: standardAllFlatEntityMaps.flatViewFieldMaps,
    });

    if (viewFieldsToUpdate.length === 0) {
      this.logger.log(
        `All calls view columns already match the standard layout for workspace ${workspaceId}, skipping`,
      );

      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Aligning ${viewFieldsToUpdate.length} all calls view column(s) for workspace ${workspaceId}`,
    );

    if (isDryRun) {
      return;
    }

    const { others, lowest } = splitViewFieldPositionUpdates(viewFieldsToUpdate);

    for (const viewFieldBatch of [others, lowest]) {
      if (viewFieldBatch.length === 0) {
        continue;
      }

      await this.runViewFieldUpdates({
        workspaceId,
        applicationUniversalIdentifier:
          twentyStandardFlatApplication.universalIdentifier,
        viewFieldsToUpdate: viewFieldBatch,
      });
    }
  }

  private async runViewFieldUpdates({
    workspaceId,
    applicationUniversalIdentifier,
    viewFieldsToUpdate,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    viewFieldsToUpdate: FlatViewField[];
  }): Promise<void> {
    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          isSystemBuild: true,
          workspaceId,
          applicationUniversalIdentifier,
          allFlatEntityOperationByMetadataName: {
            viewField: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: viewFieldsToUpdate,
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to align the all calls view columns for workspace ${workspaceId}`,
      );
    }
  }
}
