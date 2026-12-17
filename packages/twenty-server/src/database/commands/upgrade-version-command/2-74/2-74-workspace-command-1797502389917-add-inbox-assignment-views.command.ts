import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  isDefined,
  isNonEmptyArray,
  typedObjectEntries,
} from 'twenty-shared/utils';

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

const INBOX_ASSIGNMENT_VIEWS = [
  STANDARD_OBJECTS.inboxThread.views.assigned,
  STANDARD_OBJECTS.inboxThread.views.unassigned,
];

@RegisteredWorkspaceCommand('2.74.0', 1797502389917)
@Command({
  name: 'upgrade:2-74:add-inbox-assignment-views',
  description: 'Add Assigned and Unassigned views to the personal inbox',
})
export class AddInboxAssignmentViewsCommand extends ProvisionedWorkspaceCommandRunner {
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

    const missingViews = INBOX_ASSIGNMENT_VIEWS.filter(
      ({ universalIdentifier }) =>
        !isDefined(flatViewMaps.byUniversalIdentifier[universalIdentifier]),
    );

    if (!isNonEmptyArray(missingViews)) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: add ${missingViews.length} inbox assignment view(s)`,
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
      missingViews.flatMap((view) =>
        typedObjectEntries(view[key]).map(
          ([, { universalIdentifier }]) => universalIdentifier,
        ),
      );

    const allFlatEntityOperationByMetadataName = {
      view: {
        flatEntityToCreate: getStandardFlatEntitiesToCreateOrThrow({
          standardFlatEntityMaps: allFlatEntityMaps.flatViewMaps,
          existingFlatEntityMaps: flatViewMaps,
          universalIdentifiers: missingViews.map(
            ({ universalIdentifier }) => universalIdentifier,
          ),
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
        `Failed to add inbox assignment views for workspace ${workspaceId}`,
      );
    }
  }
}
