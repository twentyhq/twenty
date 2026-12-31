import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v5 } from 'uuid';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { SWITCH_TO_CHAT_ACCESS_RULES_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/switch-to-chat-access-rules-upgrade-command-name.constant';
import { buildBackfillChatMembersQuery } from 'src/database/commands/upgrade-version-command/2-78/utils/build-backfill-chat-members-query.util';
import { buildFindChatShareMoveQuery } from 'src/database/commands/upgrade-version-command/2-78/utils/build-find-chat-share-move-query.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { getWorkspaceAgentHistoryTable } from 'src/engine/metadata-modules/ai/ai-history/utils/get-workspace-agent-history-table.util';
import { InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { AccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/access-group-sync.service';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const THREAD_BATCH_SIZE = 100;

const buildTables = (workspaceId: string) => {
  const table = getWorkspaceAgentHistoryTable(workspaceId);

  return {
    thread: table('inboxThread'),
    participant: table('inboxThreadParticipant'),
  };
};

@RegisteredWorkspaceCommand('2.78.0', 1798720685558)
@Command({
  name: 'upgrade:2-78:backfill-chat-members',
  description:
    'Record the members of chats that only a participant row gave access to, and add the access rule that reads them',
})
export class BackfillChatMembersCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly threadRuleSyncService: InboxThreadRuleSyncService,
    private readonly threadAccessService: InboxThreadAccessService,
    private readonly accessGroupSyncService: AccessGroupSyncService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatObjectMetadataMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatRoleMaps',
      ]);
    const hasChatObjects = [
      STANDARD_OBJECTS.inboxThread.universalIdentifier,
      STANDARD_OBJECTS.inboxThreadParticipant.universalIdentifier,
      STANDARD_OBJECTS.workspaceMember.universalIdentifier,
    ].every((universalIdentifier) =>
      isDefined(
        flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier],
      ),
    );

    if (!hasChatObjects) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: would backfill chat members and add their access rule`,
      );

      return;
    }

    await this.runInTransaction(workspaceId, (scope) =>
      this.backfillMembers({
        scope,
        roleUniversalIdentifiers: Object.keys(
          flatRoleMaps.byUniversalIdentifier,
        ),
      }),
    );
    await this.threadRuleSyncService.syncWorkspace(workspaceId);
    await this.recomputeAccessOfMemberThreads(workspaceId);
  }

  private async backfillMembers({
    scope,
    roleUniversalIdentifiers,
  }: {
    scope: WorkspaceTransactionScope;
    roleUniversalIdentifiers: string[];
  }): Promise<void> {
    const [{ startedAt, endedAt }] = await scope.executeRawQuery(
      buildFindChatShareMoveQuery(),
      [
        scope.workspaceId,
        roleUniversalIdentifiers.map((roleUniversalIdentifier) =>
          v5('agentChatThread:owner:rule', roleUniversalIdentifier),
        ),
        SWITCH_TO_CHAT_ACCESS_RULES_UPGRADE_COMMAND_NAME,
      ],
    );

    await scope.executeRawQuery(
      buildBackfillChatMembersQuery(buildTables(scope.workspaceId)),
      [startedAt, endedAt],
    );
  }

  // Chat lists read stored access groups, and the next command drops the rule those rely on
  private async recomputeAccessOfMemberThreads(
    workspaceId: string,
  ): Promise<void> {
    let threadIds = await this.findMemberThreadIds({ workspaceId });

    if (!isNonEmptyArray(threadIds)) {
      return;
    }

    await this.accessGroupSyncService.syncAccessGroups({ workspaceId });

    while (isNonEmptyArray(threadIds)) {
      const batchThreadIds = threadIds;

      await this.runInTransaction(workspaceId, ({ executeRawQuery }) =>
        this.threadAccessService.recomputeThreadsAccess({
          workspaceId,
          threadIds: batchThreadIds,
          participantIds: [],
          transactionScope: { workspaceId, executeRawQuery },
        }),
      );

      threadIds = await this.findMemberThreadIds({
        workspaceId,
        afterThreadId: batchThreadIds[batchThreadIds.length - 1],
      });
    }
  }

  private async findMemberThreadIds({
    workspaceId,
    afterThreadId = null,
  }: {
    workspaceId: string;
    afterThreadId?: string | null;
  }): Promise<string[]> {
    const threads = await this.runInTransaction(
      workspaceId,
      ({ executeRawQuery }) =>
        executeRawQuery(
          `SELECT thread.id FROM ${buildTables(workspaceId).thread} thread
           WHERE ($1::uuid IS NULL OR thread.id > $1::uuid)
             AND EXISTS (
               SELECT 1 FROM unnest(thread."writerWorkspaceMemberIds") AS member(id)
               WHERE member.id IS DISTINCT FROM thread."workspaceMemberId"::text
                 AND member.id IS DISTINCT FROM thread."directMessageFirstWorkspaceMemberId"::text
                 AND member.id IS DISTINCT FROM thread."directMessageSecondWorkspaceMemberId"::text
             )
           ORDER BY thread.id
           LIMIT ${THREAD_BATCH_SIZE}`,
          [afterThreadId],
        ),
    );

    return threads.map(({ id }) => String(id));
  }

  private runInTransaction<TResult>(
    workspaceId: string,
    work: (scope: WorkspaceTransactionScope) => Promise<TResult>,
  ): Promise<TResult> {
    return this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      work,
      buildSystemAuthContext(workspaceId),
      { lite: true },
    );
  }
}
