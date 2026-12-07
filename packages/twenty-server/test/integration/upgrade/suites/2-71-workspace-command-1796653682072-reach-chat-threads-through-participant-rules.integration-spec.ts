import { randomUUID } from 'node:crypto';

import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';

import { type ReachChatThreadsThroughParticipantRulesCommand } from 'src/database/commands/upgrade-version-command/2-71/2-71-workspace-command-1796653682072-reach-chat-threads-through-participant-rules.command';
import { type RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

describe('2-71 workspace command - reach chat threads through participant rules (integration)', () => {
  let command: ReachChatThreadsThroughParticipantRulesCommand;
  let threadObjectMetadataId: string;
  let participantObjectMetadataId: string;
  const threadId = randomUUID();

  const runOnWorkspace = (options: { dryRun?: boolean } = {}) =>
    command.runOnWorkspace({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      options,
      index: 0,
      total: 1,
      dataSource: global.testDataSource,
    });

  beforeAll(async () => {
    command =
      getAppProviderByClassName<ReachChatThreadsThroughParticipantRulesCommand>(
        'ReachChatThreadsThroughParticipantRulesCommand',
      );
    threadObjectMetadataId = await findObjectMetadataIdByName('inboxThread');
    participantObjectMetadataId = await findObjectMetadataIdByName(
      'inboxThreadParticipant',
    );

    // A chat as shares left it: private, owned by Jane and shared with Jony
    await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."inboxThread" (id, "workspaceMemberId", "lastActivityAt", "_isPrivate") VALUES ($1, $2, now(), true)`,
      [threadId, JANE],
    );
    const [{ id: participantId }] = await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."inboxThreadParticipant" ("threadId", "workspaceMemberId", "_isPrivate") VALUES ($1, $2, true) RETURNING id`,
      [threadId, JANE],
    );

    await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."recordShare"
         ("objectMetadataId", "recordId", "principalId", "principalType", "accessLevel", "rowCause", "sourceId")
       VALUES ($1, $2, $3, 'WORKSPACE_MEMBER', 'FULL', 'OWNER', $2),
              ($1, $2, $4, 'WORKSPACE_MEMBER', 'READ_WRITE', 'MANUAL', $2),
              ($5, $6, $3, 'WORKSPACE_MEMBER', 'FULL', 'OWNER', $6)`,
      [
        threadObjectMetadataId,
        threadId,
        JANE,
        JONY,
        participantObjectMetadataId,
        participantId,
      ],
    );
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."inboxThreadParticipant" WHERE "threadId" = $1`,
      [threadId],
    );
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."inboxThread" WHERE id = $1`,
      [threadId],
    );
  });

  it('changes nothing on a dry run', async () => {
    await runOnWorkspace({ dryRun: true });

    const [{ count }] = await global.testDataSource.query(
      `SELECT COUNT(*)::int AS count FROM "${SCHEMA}"."recordShare" WHERE "recordId" = $1`,
      [threadId],
    );

    expect(count).toBe(2);
  });

  it('turns shares into participants, and chats into records read through rules', async () => {
    await runOnWorkspace();
    await getAppProviderByClassName<RecordAccessGroupComputationService>(
      'RecordAccessGroupComputationService',
    ).recomputeRecordAccessGroupIdsOfAllObjectRecords({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadataId: threadObjectMetadataId,
    });

    const participants = await global.testDataSource.query(
      `SELECT "workspaceMemberId", "_isPrivate", "archivedAt" IS NOT NULL AS "isArchived"
       FROM "${SCHEMA}"."inboxThreadParticipant" WHERE "threadId" = $1 ORDER BY "workspaceMemberId"`,
      [threadId],
    );
    const shares = await global.testDataSource.query(
      `SELECT id FROM "${SCHEMA}"."recordShare" WHERE "objectMetadataId" = ANY($1)`,
      [[threadObjectMetadataId, participantObjectMetadataId]],
    );
    const [thread] = await global.testDataSource.query(
      `SELECT "_isPrivate" FROM "${SCHEMA}"."inboxThread" WHERE id = $1`,
      [threadId],
    );

    expect(participants).toEqual(
      [
        { workspaceMemberId: JANE, _isPrivate: false, isArchived: false },
        { workspaceMemberId: JONY, _isPrivate: false, isArchived: true },
      ].sort((first, second) =>
        first.workspaceMemberId.localeCompare(second.workspaceMemberId),
      ),
    );
    expect(shares).toEqual([]);
    expect(thread._isPrivate).toBe(false);
    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
    // A guest without AI holds no chat rule at all
    await expect(
      listInboxThreadIds(APPLE_PHIL_GUEST_ACCESS_TOKEN),
    ).rejects.toThrow('PERMISSION_DENIED');
  });

  it('can run again', async () => {
    await expect(runOnWorkspace()).resolves.toBeUndefined();
  });
});
