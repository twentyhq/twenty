import { InjectDataSource } from '@nestjs/typeorm';
import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const OWNED_UNASSIGNED_THREAD_CONDITION =
  '"assigneeId" IS NULL AND "workspaceMemberId" IS NOT NULL';

@RegisteredWorkspaceCommand('2.68.0', 1796379744522)
@Command({
  name: 'upgrade:2-68:assign-inbox-threads-to-their-owner',
  description:
    'Assign the inbox threads nobody is assigned to their owner, as new threads are',
})
export class AssignInboxThreadsToTheirOwnerCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectDataSource() private readonly dataSource: DataSource,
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

    const threadObject =
      flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.agentChatThread.universalIdentifier
      ];

    if (!isDefined(threadObject)) {
      this.logger.log(
        `No inbox thread table for workspace ${workspaceId}, skipping`,
      );

      return;
    }

    const threadTable = `${escapeIdentifier(getWorkspaceSchemaName(workspaceId))}.${escapeIdentifier(computeObjectTargetTable(threadObject))}`;

    if (options.dryRun ?? false) {
      const [{ total }]: { total: number }[] = await this.dataSource.query(
        `SELECT count(*)::int AS total FROM ${threadTable} WHERE ${OWNED_UNASSIGNED_THREAD_CONDITION}`,
      );

      if (total > 0) {
        this.logger.log(
          `[DRY RUN] Would assign ${total} inbox thread(s) to their owner for workspace ${workspaceId}`,
        );
      }

      return;
    }

    const [, assignedThreadCount]: [unknown[], number] =
      await this.dataSource.query(
        `UPDATE ${threadTable} SET "assigneeId" = "workspaceMemberId" WHERE ${OWNED_UNASSIGNED_THREAD_CONDITION}`,
      );

    if (assignedThreadCount > 0) {
      this.logger.log(
        `Assigned ${assignedThreadCount} inbox thread(s) to their owner for workspace ${workspaceId}`,
      );
    }
  }
}
