import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-universal-identifier-in-universal-flat-entity-maps-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const INBOX_ASSIGNMENT_VIEWS = [
  STANDARD_OBJECTS.inboxThread.views.assigned,
  STANDARD_OBJECTS.inboxThread.views.unassigned,
];

const buildCreateOperationOrThrow = <TEntity extends SyncableFlatEntity>({
  flatEntityMaps,
  definitions,
}: {
  flatEntityMaps: FlatEntityMaps<TEntity>;
  definitions: Pick<SyncableFlatEntity, 'universalIdentifier'>[];
}) => ({
  flatEntityToCreate:
    findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow({
      flatEntityMaps,
      universalIdentifiers: definitions.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    }),
  flatEntityToDelete: [],
  flatEntityToUpdate: [],
});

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
    const { flatObjectMetadataMaps, flatViewMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatViewMaps',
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

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          shouldDeferActions: false,
          applicationUniversalIdentifier:
            twentyStandardFlatApplication.universalIdentifier,
          allFlatEntityOperationByMetadataName: {
            view: buildCreateOperationOrThrow({
              flatEntityMaps: allFlatEntityMaps.flatViewMaps,
              definitions: missingViews,
            }),
            viewField: buildCreateOperationOrThrow({
              flatEntityMaps: allFlatEntityMaps.flatViewFieldMaps,
              definitions: missingViews.flatMap(({ viewFields }) =>
                Object.values(viewFields),
              ),
            }),
            viewFilter: buildCreateOperationOrThrow({
              flatEntityMaps: allFlatEntityMaps.flatViewFilterMaps,
              definitions: missingViews.flatMap(({ viewFilters }) =>
                Object.values(viewFilters),
              ),
            }),
            viewSort: buildCreateOperationOrThrow({
              flatEntityMaps: allFlatEntityMaps.flatViewSortMaps,
              definitions: missingViews.flatMap(({ viewSorts }) =>
                Object.values(viewSorts),
              ),
            }),
          },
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
