import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { buildInboxChannelViewsToCreateForChannels } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-views-to-create-for-channels.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.74.0', 1797502810955)
@Command({
  name: 'upgrade:2-74:complete-inbox-channel-views',
  description: 'Create missing default views for existing inbox channels',
})
export class CompleteInboxChannelViewsCommand extends ProvisionedWorkspaceCommandRunner {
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
      flatAgentChatChannelMaps,
      flatViewMaps,
      flatViewFilterMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatAgentChatChannelMaps',
      'flatViewMaps',
      'flatViewFilterMaps',
    ]);

    if (
      !isDefined(
        flatObjectMetadataMaps.byUniversalIdentifier[
          STANDARD_OBJECTS.inboxThread.universalIdentifier
        ],
      )
    ) {
      return;
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const applicationUniversalIdentifier =
      workspaceCustomFlatApplication.universalIdentifier;
    const {
      viewsToCreate,
      viewFiltersToCreate,
      viewFieldsToCreate,
      viewSortsToCreate,
    } = buildInboxChannelViewsToCreateForChannels({
      channelIds: Object.values(flatAgentChatChannelMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map(({ id }) => id),
      flatViewMaps,
      flatViewFilterMaps,
      applicationUniversalIdentifier,
    });

    if (!isNonEmptyArray(viewsToCreate)) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: create ${viewsToCreate.length} inbox channel views`,
      );

      return;
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          workspaceId,
          applicationUniversalIdentifier,
          isSystemBuild: false,
          shouldDeferActions: false,
          allFlatEntityOperationByMetadataName: {
            view: {
              flatEntityToCreate: viewsToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: [],
            },
            viewFilter: {
              flatEntityToCreate: viewFiltersToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: [],
            },
            viewField: {
              flatEntityToCreate: viewFieldsToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: [],
            },
            viewSort: {
              flatEntityToCreate: viewSortsToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: [],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(result);
    }
  }
}
