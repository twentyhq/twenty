import { Command } from 'nest-commander';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import {
  buildWorkspaceMemberIdByHandleForBackfill,
  type ConnectedAccountHandleRow,
  type WorkspaceMemberHandleRow,
} from 'src/database/commands/upgrade-version-command/2-75/utils/build-workspace-member-id-by-handle-for-backfill.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

const MEMBER_HANDLE_PROVIDERS = [
  ConnectedAccountProvider.GOOGLE,
  ConnectedAccountProvider.MICROSOFT,
  ConnectedAccountProvider.IMAP_SMTP_CALDAV,
];

const PARTICIPANT_TABLE_NAMES = [
  'messageParticipant',
  'calendarEventParticipant',
];

@RegisteredWorkspaceCommand('2.75.0', 1797774123567)
@Command({
  name: 'upgrade:2-75:link-participants-to-workspace-member-handles',
  description:
    "Link unlinked participants whose handle is a member's login email, connected account handle or alias",
})
export class LinkParticipantsToWorkspaceMemberHandlesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
    dataSource,
  }: RunOnWorkspaceArgs): Promise<void> {
    if (!isDefined(dataSource)) {
      return;
    }

    const schemaName = getWorkspaceSchemaName(workspaceId);

    const workspaceMembers: WorkspaceMemberHandleRow[] = await dataSource.query(
      `SELECT "id", "userId", "userEmail" FROM ${schemaName}."workspaceMember" WHERE "deletedAt" IS NULL`,
    );

    if (!isNonEmptyArray(workspaceMembers)) {
      return;
    }

    const connectedAccounts: ConnectedAccountHandleRow[] =
      await dataSource.query(
        `SELECT "connectedAccount"."handle", "connectedAccount"."handleAliases", "userWorkspace"."userId"
         FROM core."connectedAccount" "connectedAccount"
         JOIN core."userWorkspace" "userWorkspace" ON "userWorkspace"."id" = "connectedAccount"."userWorkspaceId"
         WHERE "connectedAccount"."workspaceId" = $1
           AND "connectedAccount"."scope" = 'USER'
           AND "connectedAccount"."provider" = ANY($2)`,
        [workspaceId, MEMBER_HANDLE_PROVIDERS],
      );

    const workspaceMemberIdByHandle = buildWorkspaceMemberIdByHandleForBackfill(
      { workspaceMembers, connectedAccounts },
    );

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: link participants to ${workspaceMemberIdByHandle.size} member handles`,
      );

      return;
    }

    for (const tableName of PARTICIPANT_TABLE_NAMES) {
      await dataSource.query(
        `UPDATE ${schemaName}."${tableName}" "participant"
         SET "workspaceMemberId" = "memberHandle"."workspaceMemberId"
         FROM unnest($1::text[], $2::uuid[]) AS "memberHandle"("handle", "workspaceMemberId")
         WHERE "participant"."workspaceMemberId" IS NULL
           AND LOWER("participant"."handle") = "memberHandle"."handle"`,
        [
          [...workspaceMemberIdByHandle.keys()],
          [...workspaceMemberIdByHandle.values()],
        ],
      );
    }
  }
}
