import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { v4 as uuidv4 } from 'uuid';

import { type AssignInboxThreadsToTheirOwnerCommand } from 'src/database/commands/upgrade-version-command/2-68/2-68-workspace-command-1796379744522-assign-inbox-threads-to-their-owner.command';
import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const RUN_ON_WORKSPACE_ARGS = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  options: {},
  index: 0,
  total: 1,
};

const OWNED_UNASSIGNED_THREAD_ID = uuidv4();
const OWNED_ASSIGNED_THREAD_ID = uuidv4();
const UNOWNED_THREAD_ID = uuidv4();
const CREATED_THREAD_IDS = [
  OWNED_UNASSIGNED_THREAD_ID,
  OWNED_ASSIGNED_THREAD_ID,
  UNOWNED_THREAD_ID,
];

const readAssigneeIdsByThreadId = async (): Promise<
  Record<string, string | null>
> => {
  const threads: { id: string; assigneeId: string | null }[] =
    await global.testDataSource.query(
      `SELECT id, "assigneeId" FROM "${SCHEMA}"."inboxThread" WHERE id = ANY($1::uuid[])`,
      [CREATED_THREAD_IDS],
    );

  return Object.fromEntries(
    threads.map(({ id, assigneeId }) => [id, assigneeId]),
  );
};

describe('upgrade:2-68:assign-inbox-threads-to-their-owner', () => {
  let command: AssignInboxThreadsToTheirOwnerCommand;
  let unassignedOwnedThreadIdsBefore: string[];

  beforeAll(async () => {
    command = getAppProviderByClassName<AssignInboxThreadsToTheirOwnerCommand>(
      'AssignInboxThreadsToTheirOwnerCommand',
    );

    const unassignedOwnedThreads: { id: string }[] =
      await global.testDataSource.query(
        `SELECT id FROM "${SCHEMA}"."inboxThread" WHERE "assigneeId" IS NULL AND "workspaceMemberId" IS NOT NULL`,
      );

    unassignedOwnedThreadIdsBefore = unassignedOwnedThreads.map(({ id }) => id);

    await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."inboxThread" (id, title, "workspaceMemberId", "assigneeId")
       VALUES ($1, 'Owned', $4, NULL), ($2, 'Owned and assigned', $4, $5), ($3, 'Unowned', NULL, NULL)`,
      [
        OWNED_UNASSIGNED_THREAD_ID,
        OWNED_ASSIGNED_THREAD_ID,
        UNOWNED_THREAD_ID,
        JANE,
        JONY,
      ],
    );
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."inboxThread" WHERE id = ANY($1::uuid[])`,
      [CREATED_THREAD_IDS],
    );
    await global.testDataSource.query(
      `UPDATE "${SCHEMA}"."inboxThread" SET "assigneeId" = NULL WHERE id = ANY($1::uuid[])`,
      [unassignedOwnedThreadIdsBefore],
    );
  });

  it('changes nothing on a dry run', async () => {
    await command.runOnWorkspace({
      ...RUN_ON_WORKSPACE_ARGS,
      options: { dryRun: true },
    });

    expect(await readAssigneeIdsByThreadId()).toEqual({
      [OWNED_UNASSIGNED_THREAD_ID]: null,
      [OWNED_ASSIGNED_THREAD_ID]: JONY,
      [UNOWNED_THREAD_ID]: null,
    });
  });

  it('assigns owned threads nobody is assigned to their owner, without events', async () => {
    const emitDatabaseBatchEvent = jest.spyOn(
      getAppProviderByClassName<WorkspaceEventEmitter>('WorkspaceEventEmitter'),
      'emitDatabaseBatchEvent',
    );

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await readAssigneeIdsByThreadId()).toEqual({
      [OWNED_UNASSIGNED_THREAD_ID]: JANE,
      [OWNED_ASSIGNED_THREAD_ID]: JONY,
      [UNOWNED_THREAD_ID]: null,
    });
    expect(emitDatabaseBatchEvent).not.toHaveBeenCalled();

    emitDatabaseBatchEvent.mockRestore();
  });
});
