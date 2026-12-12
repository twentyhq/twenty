import { InjectDataSource } from '@nestjs/typeorm';
import { Command } from 'nest-commander';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { AccessGroupSyncSchedulerService } from 'src/engine/permissions/internal/access-group/services/access-group-sync-scheduler.service';

@RegisteredWorkspaceCommand('2.72.0', 1797085429378)
@Command({
  name: 'upgrade:2-72:resync-current-member-rls-access-groups',
  description:
    'Rebuild the record access groups of row level predicates selecting the current workspace member, which were computed without the predicate',
})
export class ResyncCurrentMemberRlsAccessGroupsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly accessGroupSyncSchedulerService: AccessGroupSyncSchedulerService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const [{ hasCurrentMemberPredicate }]: {
      hasCurrentMemberPredicate: boolean;
    }[] = await this.dataSource.query(
      `SELECT EXISTS (
         SELECT 1 FROM core."rowLevelPermissionPredicate"
         WHERE "workspaceId" = $1
           AND "deletedAt" IS NULL
           AND (
             "value" @> '{"isCurrentWorkspaceMemberSelected": true}'::jsonb
             OR (
               jsonb_typeof("value") = 'string'
               AND ("value" #>> '{}') ~ '"isCurrentWorkspaceMemberSelected"\\s*:\\s*true'
             )
           )
       ) AS "hasCurrentMemberPredicate"`,
      [workspaceId],
    );

    if (!hasCurrentMemberPredicate) {
      return;
    }

    if (options.dryRun ?? false) {
      this.logger.log(
        `[DRY RUN] Would resync the access groups of workspace ${workspaceId}`,
      );

      return;
    }

    await this.accessGroupSyncSchedulerService.scheduleSync({ workspaceId });

    this.logger.log(
      `Scheduled the access group resync of workspace ${workspaceId}`,
    );
  }
}
