import { Command } from 'nest-commander';
import { getObjectPermissionUniversalIdentifier } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';

const CHANNEL_TARGET_AND_PARTICIPANT_OBJECT_UNIVERSAL_IDENTIFIERS =
  new Set<string>([
    STANDARD_OBJECTS.messageThreadTarget.universalIdentifier,
    STANDARD_OBJECTS.messageParticipant.universalIdentifier,
    STANDARD_OBJECTS.calendarEventTarget.universalIdentifier,
    STANDARD_OBJECTS.calendarEventParticipant.universalIdentifier,
  ]);

const isNoAccessRowLeftByRevoke = (
  objectPermission: Pick<
    UniversalFlatObjectPermission,
    | 'universalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'roleUniversalIdentifier'
    | 'objectMetadataUniversalIdentifier'
    | 'canReadObjectRecords'
    | 'canCreateObjectRecords'
    | 'canUpdateObjectRecords'
    | 'canSoftDeleteObjectRecords'
    | 'canDestroyObjectRecords'
  >,
): boolean =>
  objectPermission.universalIdentifier ===
    getObjectPermissionUniversalIdentifier({
      applicationUniversalIdentifier:
        objectPermission.applicationUniversalIdentifier,
      roleUniversalIdentifier: objectPermission.roleUniversalIdentifier,
      objectUniversalIdentifier:
        objectPermission.objectMetadataUniversalIdentifier,
    }) &&
  objectPermission.canReadObjectRecords === false &&
  objectPermission.canCreateObjectRecords === false &&
  objectPermission.canUpdateObjectRecords === false &&
  objectPermission.canSoftDeleteObjectRecords === false &&
  objectPermission.canDestroyObjectRecords === false;

@RegisteredWorkspaceCommand('2.67.0', 1796225330161)
@Command({
  name: 'upgrade:2-67:restore-role-access-to-channel-targets-and-participants',
  description:
    'Delete the no-access object permissions the 2.64 channel visibility revoke put on message and calendar targets and participants, so user roles fall back to their own record permissions',
})
export class RestoreRoleAccessToChannelTargetsAndParticipantsCommand extends ProvisionedWorkspaceCommandRunner {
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
    const { flatRoleMaps, flatObjectPermissionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatObjectPermissionMaps',
      ]);
    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const userRoleUniversalIdentifiers = new Set(
      Object.values(flatRoleMaps.byUniversalIdentifier)
        .filter(isDefined)
        .filter(({ canBeAssignedToUsers }) => canBeAssignedToUsers)
        .map(({ universalIdentifier }) => universalIdentifier),
    );

    const revokedObjectPermissions = Object.values(
      flatObjectPermissionMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(({ objectMetadataUniversalIdentifier }) =>
        CHANNEL_TARGET_AND_PARTICIPANT_OBJECT_UNIVERSAL_IDENTIFIERS.has(
          objectMetadataUniversalIdentifier,
        ),
      )
      .filter(({ roleUniversalIdentifier }) =>
        userRoleUniversalIdentifiers.has(roleUniversalIdentifier),
      )
      .filter(isNoAccessRowLeftByRevoke);

    const revokedObjectPermissionsByApplication = new Map<
      string,
      UniversalFlatObjectPermission[]
    >();

    for (const objectPermission of revokedObjectPermissions) {
      const { applicationUniversalIdentifier } = objectPermission;

      revokedObjectPermissionsByApplication.set(
        applicationUniversalIdentifier,
        [
          ...(revokedObjectPermissionsByApplication.get(
            applicationUniversalIdentifier,
          ) ?? []),
          objectPermission,
        ],
      );
    }

    for (const [
      applicationUniversalIdentifier,
      revokedObjectPermissions,
    ] of revokedObjectPermissionsByApplication) {
      this.logger.log(
        `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: deleting ${revokedObjectPermissions.length} no-access object permission(s) on channel targets and participants for application ${applicationUniversalIdentifier}`,
      );

      if (options.dryRun) {
        continue;
      }

      const migrationArgs = {
        workspaceId,
        isSystemBuild: true,
        applicationUniversalIdentifier,
        allFlatEntityOperationByMetadataName: {
          objectPermission: {
            flatEntityToCreate: [],
            flatEntityToUpdate: [],
            flatEntityToDelete: revokedObjectPermissions,
          },
        },
      };

      const result =
        applicationUniversalIdentifier ===
        twentyStandardFlatApplication.universalIdentifier
          ? await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
              migrationArgs,
            )
          : await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
              migrationArgs,
            );

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(
          result,
          `Failed to restore role access to channel targets and participants for application ${applicationUniversalIdentifier} in workspace ${workspaceId}`,
        );
      }
    }
  }
}
