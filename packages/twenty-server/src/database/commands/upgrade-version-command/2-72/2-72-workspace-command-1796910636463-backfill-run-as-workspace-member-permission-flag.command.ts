import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RUN_AS_WORKSPACE_MEMBER_PERMISSION_FLAG } from 'src/database/commands/upgrade-version-command/2-72/constants/run-as-workspace-member-permission-flag.constant';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.72.0', 1796910636463)
@Command({
  name: 'upgrade:2-72:backfill-run-as-workspace-member-permission-flag',
  description:
    'Create the RUN_AS_WORKSPACE_MEMBER standard permission flag in workspaces that lack it',
})
export class BackfillRunAsWorkspaceMemberPermissionFlagCommand extends ProvisionedWorkspaceCommandRunner {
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
    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { flatPermissionFlagMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatPermissionFlagMaps',
      ]);

    if (
      isDefined(
        flatPermissionFlagMaps.byUniversalIdentifier[
          RUN_AS_WORKSPACE_MEMBER_PERMISSION_FLAG.universalIdentifier
        ],
      )
    ) {
      return;
    }

    const isKeyTakenByAnotherApplication = Object.values(
      flatPermissionFlagMaps.byUniversalIdentifier,
    ).some(
      (permissionFlag) =>
        permissionFlag?.key === RUN_AS_WORKSPACE_MEMBER_PERMISSION_FLAG.key,
    );

    if (isKeyTakenByAnotherApplication) {
      this.logger.warn(
        `Workspace ${workspaceId}: another application already registered permission flag key ${RUN_AS_WORKSPACE_MEMBER_PERMISSION_FLAG.key}; skipping the standard flag`,
      );

      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: creating standard permission flag ${RUN_AS_WORKSPACE_MEMBER_PERMISSION_FLAG.key}`,
    );

    if (options.dryRun) {
      return;
    }

    const now = new Date().toISOString();

    const runAsWorkspaceMemberPermissionFlag: FlatPermissionFlag = {
      id: v4(),
      ...RUN_AS_WORKSPACE_MEMBER_PERMISSION_FLAG,
      workspaceId,
      applicationId: twentyStandardFlatApplication.id,
      applicationUniversalIdentifier:
        twentyStandardFlatApplication.universalIdentifier,
      rolePermissionFlagIds: [],
      rolePermissionFlagUniversalIdentifiers: [],
      createdAt: now,
      updatedAt: now,
    };

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            twentyStandardFlatApplication.universalIdentifier,
          allFlatEntityOperationByMetadataName: {
            permissionFlag: {
              flatEntityToCreate: [runAsWorkspaceMemberPermissionFlag],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to create the RUN_AS_WORKSPACE_MEMBER permission flag for workspace ${workspaceId}`,
      );
    }
  }
}
