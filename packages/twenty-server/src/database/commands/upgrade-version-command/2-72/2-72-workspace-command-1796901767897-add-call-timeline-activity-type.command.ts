import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatTimelineActivityType } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

// Replaying 2.72 must not pick up call timeline changes from later releases
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-64aa-4b6f-b003-9c74b97cee20';
const TIMELINE_ACTIVITY_OBJECT_UNIVERSAL_IDENTIFIER =
  '20202020-6736-4337-b5c4-8b39fae325a5';
const CALL_OBJECT_UNIVERSAL_IDENTIFIER = '818d7fd0-a166-41e5-ba53-bebfc6622b5f';
const CALL_TARGETS_FIELD_UNIVERSAL_IDENTIFIER =
  '7daf1bee-5e14-436b-9222-c9d197d9e358';
const CALL_STARTED_AT_FIELD_UNIVERSAL_IDENTIFIER =
  '80214423-c9cb-4719-804e-4c2873f1fa1a';
const CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER =
  '20202020-0d1a-4f0e-8a55-1c0a2f0a2c13';

@RegisteredWorkspaceCommand('2.72.0', 1796901767897)
@Command({
  name: 'upgrade:2-72:add-call-timeline-activity-type',
  description:
    'Show calls on the timelines of the people, companies and opportunities they are filed on',
})
export class AddCallTimelineActivityTypeCommand extends ProvisionedWorkspaceCommandRunner {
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
    const {
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      flatTimelineActivityTypeMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatFieldMetadataMaps',
      'flatObjectMetadataMaps',
      'flatTimelineActivityTypeMaps',
    ]);

    if (
      isDefined(
        flatTimelineActivityTypeMaps.byUniversalIdentifier[
          CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER
        ],
      )
    ) {
      return;
    }

    const hasCallTimelineMetadata =
      isDefined(
        flatObjectMetadataMaps.byUniversalIdentifier[
          TIMELINE_ACTIVITY_OBJECT_UNIVERSAL_IDENTIFIER
        ],
      ) &&
      isDefined(
        flatObjectMetadataMaps.byUniversalIdentifier[
          CALL_OBJECT_UNIVERSAL_IDENTIFIER
        ],
      ) &&
      isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          CALL_TARGETS_FIELD_UNIVERSAL_IDENTIFIER
        ],
      ) &&
      isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          CALL_STARTED_AT_FIELD_UNIVERSAL_IDENTIFIER
        ],
      );

    if (!hasCallTimelineMetadata) {
      this.logger.warn(
        `Call or timeline metadata is missing for workspace ${workspaceId}, skipping call timeline activity type`,
      );

      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Adding call timeline activity type for workspace ${workspaceId}`,
    );

    if (isDryRun) {
      return;
    }

    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const now = new Date().toISOString();
    const callLinkedTimelineActivityType: FlatTimelineActivityType = {
      id: v4(),
      workspaceId,
      applicationId: twentyStandardFlatApplication.id,
      applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      universalIdentifier:
        CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER,
      name: 'callLinked',
      label: 'had a call',
      action: 'linked',
      icon: 'IconPhone',
      frontComponentUniversalIdentifier: null,
      objectUniversalIdentifier: CALL_OBJECT_UNIVERSAL_IDENTIFIER,
      targetRelationFieldUniversalIdentifier:
        CALL_TARGETS_FIELD_UNIVERSAL_IDENTIFIER,
      triggerFieldUniversalIdentifiers: null,
      happensAtFieldUniversalIdentifier:
        CALL_STARTED_AT_FIELD_UNIVERSAL_IDENTIFIER,
      replacesTimelineActivityTypeUniversalIdentifier: null,
      isActive: true,
      overrides: null,
      createdAt: now,
      updatedAt: now,
    };

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          allFlatEntityOperationByMetadataName: {
            timelineActivityType: {
              flatEntityToCreate: [callLinkedTimelineActivityType],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to add call timeline activity type for workspace ${workspaceId}`,
      );
    }
  }
}
