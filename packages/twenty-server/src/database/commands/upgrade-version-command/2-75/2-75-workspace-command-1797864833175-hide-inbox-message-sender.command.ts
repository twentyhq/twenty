import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildInboxSenderViewFieldUpdates } from 'src/database/commands/upgrade-version-command/2-75/utils/build-inbox-sender-view-field-updates.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { INBOX_CHANNEL_VIEW_DEFINITIONS } from 'src/engine/metadata-modules/inbox-channel/constants/inbox-channel-view-definitions.constant';
import { doesInboxChannelViewMatchDefinition } from 'src/engine/metadata-modules/inbox-channel/utils/does-inbox-channel-view-match-definition.util';
import { getInboxChannelIdFromViewFilter } from 'src/engine/metadata-modules/inbox-channel/utils/get-inbox-channel-id-from-view-filter.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.75.0', 1797864833175)
@Command({
  name: 'upgrade:2-75:hide-inbox-message-sender',
  description: 'Hide the separate sender field in default inbox lists',
})
export class HideInboxMessageSenderCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly migrationService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatViewMaps, flatViewFieldMaps, flatViewFilterMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatViewMaps',
        'flatViewFieldMaps',
        'flatViewFilterMaps',
      ]);

    const standardViews = Object.values(STANDARD_OBJECTS.inboxThread.views)
      .map(
        ({ universalIdentifier }) =>
          flatViewMaps.byUniversalIdentifier[universalIdentifier],
      )
      .filter(isDefined);
    const channelViews = Object.values(flatViewMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((view) => {
        if (
          view.objectMetadataUniversalIdentifier !==
          STANDARD_OBJECTS.inboxThread.universalIdentifier
        ) {
          return false;
        }

        const viewFilters = view.viewFilterUniversalIdentifiers
          .map(
            (identifier) =>
              flatViewFilterMaps.byUniversalIdentifier[identifier],
          )
          .filter(isDefined);

        return (
          viewFilters.some((filter) =>
            isDefined(getInboxChannelIdFromViewFilter(filter)),
          ) &&
          INBOX_CHANNEL_VIEW_DEFINITIONS.some((definition) =>
            doesInboxChannelViewMatchDefinition({
              view,
              viewFilters,
              definition,
            }),
          )
        );
      });

    if (!isNonEmptyArray(standardViews) && !isNonEmptyArray(channelViews)) {
      return;
    }

    const { twentyStandardFlatApplication, workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    for (const { applicationUniversalIdentifier, views, isSystemBuild } of [
      {
        applicationUniversalIdentifier:
          twentyStandardFlatApplication.universalIdentifier,
        views: standardViews,
        isSystemBuild: true,
      },
      {
        applicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        views: channelViews,
        isSystemBuild: false,
      },
    ]) {
      const fieldsToUpdate = buildInboxSenderViewFieldUpdates({
        applicationUniversalIdentifier,
        views,
        viewFieldsByUniversalIdentifier:
          flatViewFieldMaps.byUniversalIdentifier,
        now: new Date().toISOString(),
      });

      if (!isNonEmptyArray(fieldsToUpdate)) {
        continue;
      }

      if (options.dryRun) {
        this.logger.log(
          `[DRY RUN] Workspace ${workspaceId}: hide the sender in ${fieldsToUpdate.length} inbox lists`,
        );
        continue;
      }

      const migration = {
        workspaceId,
        applicationUniversalIdentifier,
        isSystemBuild,
        shouldDeferActions: false,
        allFlatEntityOperationByMetadataName: {
          viewField: {
            flatEntityToCreate: [],
            flatEntityToDelete: [],
            flatEntityToUpdate: fieldsToUpdate,
          },
        },
      };

      const result = isSystemBuild
        ? await this.migrationService.validateBuildAndRunLegacyWorkspaceMigration(
            migration,
          )
        : await this.migrationService.validateBuildAndRunWorkspaceMigration(
            migration,
          );

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(result);
      }
    }
  }
}
