import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { AccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/access-group-sync.service';
import { AccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/access-group.repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@RegisteredWorkspaceCommand('2.78.0', 1798784604000)
@Command({
  name: 'upgrade:2-78:sync-missing-chat-access-groups',
  description:
    'Create the access groups of the chat rules in workspaces where the queued sync never ran',
})
export class SyncMissingChatAccessGroupsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly accessGroupRepository: AccessGroupRepository,
    private readonly accessGroupSyncService: AccessGroupSyncService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);
    const inboxThreadObjectMetadata =
      flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.inboxThread.universalIdentifier
      ];

    if (!isDefined(inboxThreadObjectMetadata)) {
      return;
    }

    const inboxThreadAccessGroups =
      await this.accessGroupRepository.findAccessGroupsOfObjects({
        workspaceId,
        objectMetadataIds: [inboxThreadObjectMetadata.id],
      });

    if (inboxThreadAccessGroups.some(({ type }) => type !== 'ALL_RECORDS')) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: syncing the missing chat access groups`,
    );

    if (options.dryRun) {
      return;
    }

    // Not queued: these workspaces are missing the groups because a queued sync was lost
    await this.accessGroupSyncService.syncAccessGroups({ workspaceId });
  }
}
