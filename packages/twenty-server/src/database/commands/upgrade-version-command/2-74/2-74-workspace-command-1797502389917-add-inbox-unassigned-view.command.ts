import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { getStandardFlatEntitiesToCreateOrThrow } from 'src/database/commands/upgrade-version-command/2-10/utils/get-standard-flat-entities-to-create-or-throw.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const UNASSIGNED_VIEW = STANDARD_OBJECTS.inboxThread.views.unassigned;

@RegisteredWorkspaceCommand('2.74.0', 1797502389917)
@Command({
  name: 'upgrade:2-74:add-inbox-unassigned-view',
  description: 'Add the Unassigned view to the personal inbox',
})
export class AddInboxUnassignedViewCommand extends ProvisionedWorkspaceCommandRunner {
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
    const {
      flatObjectMetadataMaps,
      flatViewMaps,
      flatViewFieldMaps,
      flatViewFilterMaps,
      flatViewSortMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatViewMaps',
      'flatViewFieldMaps',
      'flatViewFilterMaps',
      'flatViewSortMaps',
    ]);

    const hasInboxThread = isDefined(
      flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.inboxThread.universalIdentifier
      ],
    );

    if (!hasInboxThread) {
      return;
    }

    const hasUnassignedView = isDefined(
      flatViewMaps.byUniversalIdentifier[UNASSIGNED_VIEW.universalIdentifier],
    );

    if (hasUnassignedView) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: add the Unassigned inbox view`,
      );

      return;
    }

    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const { allFlatEntityMaps } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: new Date().toISOString(),
        workspaceId,
        twentyStandardApplicationId: twentyStandardFlatApplication.id,
      });

    const getChildUniversalIdentifiers = (
      key: 'viewFields' | 'viewFilters' | 'viewSorts',
    ) =>
      typedObjectEntries(UNASSIGNED_VIEW[key]).map(
        ([, { universalIdentifier }]) => universalIdentifier,
      );

    const allFlatEntityOperationByMetadataName = {
      view: {
        flatEntityToCreate: getStandardFlatEntitiesToCreateOrThrow({
          standardFlatEntityMaps: allFlatEntityMaps.flatViewMaps,
          existingFlatEntityMaps: flatViewMaps,
          universalIdentifiers: [UNASSIGNED_VIEW.universalIdentifier],
        }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      viewField: {
        flatEntityToCreate: getStandardFlatEntitiesToCreateOrThrow({
          standardFlatEntityMaps: allFlatEntityMaps.flatViewFieldMaps,
          existingFlatEntityMaps: flatViewFieldMaps,
          universalIdentifiers: getChildUniversalIdentifiers('viewFields'),
        }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      viewFilter: {
        flatEntityToCreate: getStandardFlatEntitiesToCreateOrThrow({
          standardFlatEntityMaps: allFlatEntityMaps.flatViewFilterMaps,
          existingFlatEntityMaps: flatViewFilterMaps,
          universalIdentifiers: getChildUniversalIdentifiers('viewFilters'),
        }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      viewSort: {
        flatEntityToCreate: getStandardFlatEntitiesToCreateOrThrow({
          standardFlatEntityMaps: allFlatEntityMaps.flatViewSortMaps,
          existingFlatEntityMaps: flatViewSortMaps,
          universalIdentifiers: getChildUniversalIdentifiers('viewSorts'),
        }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
    };

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          shouldDeferActions: false,
          applicationUniversalIdentifier:
            twentyStandardFlatApplication.universalIdentifier,
          allFlatEntityOperationByMetadataName,
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to add the Unassigned inbox view for workspace ${workspaceId}`,
      );
    }
  }
}
