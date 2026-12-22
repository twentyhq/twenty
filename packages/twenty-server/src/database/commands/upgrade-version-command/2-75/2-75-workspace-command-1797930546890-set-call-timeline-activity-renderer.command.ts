import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-linked-timeline-activity-type-universal-identifier.constant';
import { CALL_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-timeline-activity-renderer-universal-identifier.constant';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.75.0', 1797930546890)
@Command({
  name: 'upgrade:2-75:set-call-timeline-activity-renderer',
  description:
    'Open call timeline entries into a card showing the kind of call',
})
export class SetCallTimelineActivityRendererCommand extends ProvisionedWorkspaceCommandRunner {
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
    const isDryRun = options.dryRun ?? false;
    const { flatTimelineActivityTypeMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatTimelineActivityTypeMaps',
      ]);

    const callLinkedTimelineActivityType =
      flatTimelineActivityTypeMaps.byUniversalIdentifier[
        CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER
      ];

    if (!isDefined(callLinkedTimelineActivityType)) {
      this.logger.warn(
        `Call timeline activity type does not exist for workspace ${workspaceId}, skipping its renderer`,
      );

      return;
    }

    if (
      callLinkedTimelineActivityType.frontComponentUniversalIdentifier ===
      CALL_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIER
    ) {
      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Setting call timeline activity renderer for workspace ${workspaceId}`,
    );

    if (isDryRun) {
      return;
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          isSystemBuild: true,
          workspaceId,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          allFlatEntityOperationByMetadataName: {
            timelineActivityType: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [
                {
                  ...callLinkedTimelineActivityType,
                  frontComponentUniversalIdentifier:
                    CALL_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIER,
                },
              ],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to set call timeline activity renderer for workspace ${workspaceId}`,
      );
    }
  }
}
