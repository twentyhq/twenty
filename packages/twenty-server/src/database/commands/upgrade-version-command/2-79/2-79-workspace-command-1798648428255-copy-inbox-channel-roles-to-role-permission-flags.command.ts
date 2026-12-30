import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { fromInboxChannelRoleToUniversalFlatRolePermissionFlag } from 'src/engine/core-modules/application/application-manifest/converters/from-inbox-channel-role-to-universal-flat-role-permission-flag.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const toChannelAccessKey = ({
  roleUniversalIdentifier,
  channelUniversalIdentifier,
}: {
  roleUniversalIdentifier: string;
  channelUniversalIdentifier: string;
}) => `${roleUniversalIdentifier}:${channelUniversalIdentifier}`;

@RegisteredWorkspaceCommand('2.79.0', 1798648428255)
@Command({
  name: 'upgrade:2-79:copy-inbox-channel-roles-to-role-permission-flags',
  description:
    'Store who can open each inbox channel in rolePermissionFlag as well',
})
export class CopyInboxChannelRolesToRolePermissionFlagsCommand extends ProvisionedWorkspaceCommandRunner {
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
    const { flatAgentChatChannelRoleMaps, flatRolePermissionFlagMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatAgentChatChannelRoleMaps',
        'flatRolePermissionFlagMaps',
      ]);
    const channelRoles = Object.values(
      flatAgentChatChannelRoleMaps.byUniversalIdentifier,
    ).filter(isDefined);
    const channelPermissionFlags = Object.values(
      flatRolePermissionFlagMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .flatMap((rolePermissionFlag) =>
        isDefined(rolePermissionFlag.inboxChannelUniversalIdentifier)
          ? [
              {
                rolePermissionFlag,
                channelAccessKey: toChannelAccessKey({
                  roleUniversalIdentifier:
                    rolePermissionFlag.roleUniversalIdentifier,
                  channelUniversalIdentifier:
                    rolePermissionFlag.inboxChannelUniversalIdentifier,
                }),
              },
            ]
          : [],
      );
    const copiedKeys = new Set(
      channelPermissionFlags.map(({ channelAccessKey }) => channelAccessKey),
    );
    const channelRoleKeys = new Set(channelRoles.map(toChannelAccessKey));

    const channelRolesToCopy = channelRoles.filter(
      (channelRole) => !copiedKeys.has(toChannelAccessKey(channelRole)),
    );
    // A server on the previous version may have closed a channel since it was copied
    const rolePermissionFlagsToDelete = channelPermissionFlags
      .filter(({ channelAccessKey }) => !channelRoleKeys.has(channelAccessKey))
      .map(({ rolePermissionFlag }) => rolePermissionFlag);

    if (
      channelRolesToCopy.length === 0 &&
      rolePermissionFlagsToDelete.length === 0
    ) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: copying ${channelRolesToCopy.length} inbox channel role(s), removing ${rolePermissionFlagsToDelete.length} stale copies`,
    );

    if (options.dryRun) {
      return;
    }

    const now = new Date().toISOString();
    const applicationUniversalIdentifiers = new Set(
      [...channelRolesToCopy, ...rolePermissionFlagsToDelete].map(
        ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
      ),
    );

    for (const applicationUniversalIdentifier of applicationUniversalIdentifiers) {
      const isOwnedByApplication = (flatEntity: {
        applicationUniversalIdentifier: string;
      }) =>
        flatEntity.applicationUniversalIdentifier ===
        applicationUniversalIdentifier;

      const result =
        await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
          {
            isSystemBuild: true,
            workspaceId,
            applicationUniversalIdentifier,
            allFlatEntityOperationByMetadataName: {
              rolePermissionFlag: {
                flatEntityToCreate: channelRolesToCopy
                  .filter(isOwnedByApplication)
                  .map(
                    ({ channelUniversalIdentifier, roleUniversalIdentifier }) =>
                      fromInboxChannelRoleToUniversalFlatRolePermissionFlag({
                        inboxChannelUniversalIdentifier:
                          channelUniversalIdentifier,
                        roleUniversalIdentifier,
                        applicationUniversalIdentifier,
                        now,
                      }),
                  ),
                flatEntityToDelete:
                  rolePermissionFlagsToDelete.filter(isOwnedByApplication),
                flatEntityToUpdate: [],
              },
            },
          },
        );

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(result);
      }
    }
  }
}
