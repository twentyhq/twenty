import { randomUUID } from 'crypto';

import { restoreWorkspaceAccessGroups } from 'test/integration/permissions/utils/restore-workspace-access-groups.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { type SyncMissingChatAccessGroupsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798784604000-sync-missing-chat-access-groups.command';
import { type AccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/access-group-sync.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const ACCESS_GROUP_TABLE = `"${SCHEMA}"."accessGroup"`;
const IS_CHAT_RULE_GROUP = `"type" <> 'ALL_RECORDS' AND "objectMetadataId" IN (
  SELECT "id" FROM core."objectMetadata"
  WHERE "workspaceId" = $1 AND "nameSingular" LIKE 'inboxThread%'
)`;

const findChatRuleGroupHashes = async (): Promise<string[]> => {
  const accessGroups: { groupHash: string }[] =
    await global.testDataSource.query(
      `SELECT "groupHash" FROM ${ACCESS_GROUP_TABLE} WHERE ${IS_CHAT_RULE_GROUP} ORDER BY "groupHash"`,
      [SEED_APPLE_WORKSPACE_ID],
    );

  return accessGroups.map(({ groupHash }) => groupHash);
};

describe('2-78 workspace command - sync missing chat access groups (integration)', () => {
  let command: SyncMissingChatAccessGroupsCommand;
  let expectedGroupHashes: string[];
  const threadId = randomUUID();

  const runCommand = (options: { dryRun?: boolean } = {}) =>
    command.runOnWorkspace({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      options,
      index: 0,
      total: 1,
      dataSource: global.testDataSource,
    });

  beforeAll(async () => {
    command = getAppProviderByClassName<SyncMissingChatAccessGroupsCommand>(
      'SyncMissingChatAccessGroupsCommand',
    );
    await getAppProviderByClassName<AccessGroupSyncService>(
      'AccessGroupSyncService',
    ).syncAccessGroups({ workspaceId: SEED_APPLE_WORKSPACE_ID });
    expectedGroupHashes = await findChatRuleGroupHashes();
  });

  beforeEach(async () => {
    await global.testDataSource.query(
      `DELETE FROM ${ACCESS_GROUP_TABLE} WHERE ${IS_CHAT_RULE_GROUP}`,
      [SEED_APPLE_WORKSPACE_ID],
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."inboxThread" WHERE "id" = $1`,
      [threadId],
    );
    await restoreWorkspaceAccessGroups({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      recomputedObjectNamesSingular: [
        'inboxThread',
        'inboxThreadParticipant',
        'inboxThreadTarget',
      ],
    });
  });

  it('changes nothing on a dry run', async () => {
    await runCommand({ dryRun: true });

    expect(await findChatRuleGroupHashes()).toEqual([]);
  });

  it('creates the missing groups before it returns, then makes the chats readable again', async () => {
    await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."inboxThread" ("id", "workspaceMemberId") VALUES ($1, $2)`,
      [threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    );

    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);

    await runCommand();

    expect(expectedGroupHashes.length).toBeGreaterThan(0);
    expect(await findChatRuleGroupHashes()).toEqual(expectedGroupHashes);

    await waitForAllJobsToFinish();

    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
  });

  it('does not sync a workspace that has its chat groups', async () => {
    await runCommand();
    await waitForAllJobsToFinish();

    const syncAccessGroups = jest.spyOn(
      getAppProviderByClassName<AccessGroupSyncService>(
        'AccessGroupSyncService',
      ),
      'syncAccessGroups',
    );

    await runCommand();

    expect(syncAccessGroups).not.toHaveBeenCalled();
  });
});
