import { randomUUID } from 'crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type LinkParticipantsToWorkspaceMemberHandlesCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797774123567-link-participants-to-workspace-member-handles.command';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const JANE_ACCOUNT_HANDLE = 'jane-deletable@apple.dev';
const TIM_ACCOUNT_HANDLE = 'tim@apple.dev';
const JANE_ALIAS = `jane-alias-${randomUUID()}@apple.dev`;
const SHARED_ALIAS = `shared-${randomUUID()}@apple.dev`;
const EXTERNAL_HANDLE = `external-${randomUUID()}@customer.test`;

describe('Link participants to workspace member handles', () => {
  const messageThreadId = randomUUID();
  const messageId = randomUUID();
  const calendarEventId = randomUUID();

  const setAccountHandleAliases = (handle: string, handleAliases: string[]) =>
    global.testDataSource.query(
      `UPDATE core."connectedAccount" SET "handleAliases" = $1 WHERE "workspaceId" = $2 AND "handle" = $3`,
      [handleAliases, SEED_APPLE_WORKSPACE_ID, handle],
    );

  const readWorkspaceMemberIdByHandle = async ({
    tableName,
    sourceColumnName,
    sourceId,
  }: {
    tableName: string;
    sourceColumnName: string;
    sourceId: string;
  }): Promise<Record<string, string | null>> => {
    const rows: { handle: string; workspaceMemberId: string | null }[] =
      await global.testDataSource.query(
        `SELECT "handle", "workspaceMemberId" FROM ${SCHEMA}."${tableName}" WHERE "${sourceColumnName}" = $1`,
        [sourceId],
      );

    return Object.fromEntries(
      rows.map(({ handle, workspaceMemberId }) => [handle, workspaceMemberId]),
    );
  };

  const readMessageParticipants = () =>
    readWorkspaceMemberIdByHandle({
      tableName: 'messageParticipant',
      sourceColumnName: 'messageId',
      sourceId: messageId,
    });

  beforeAll(async () => {
    await setAccountHandleAliases(JANE_ACCOUNT_HANDLE, [
      JANE_ALIAS,
      SHARED_ALIAS,
    ]);
    await setAccountHandleAliases(TIM_ACCOUNT_HANDLE, [SHARED_ALIAS]);

    await global.testDataSource.query(
      `INSERT INTO ${SCHEMA}."messageThread" ("id") VALUES ($1)`,
      [messageThreadId],
    );
    await global.testDataSource.query(
      `INSERT INTO ${SCHEMA}."message" ("id", "messageThreadId") VALUES ($1, $2)`,
      [messageId, messageThreadId],
    );
    await global.testDataSource.query(
      `INSERT INTO ${SCHEMA}."calendarEvent" ("id") VALUES ($1)`,
      [calendarEventId],
    );

    for (const handle of [
      'Jane.Austen@apple.dev',
      JANE_ACCOUNT_HANDLE,
      JANE_ALIAS,
      SHARED_ALIAS,
      EXTERNAL_HANDLE,
    ]) {
      await global.testDataSource.query(
        `INSERT INTO ${SCHEMA}."messageParticipant" ("id", "messageId", "handle", "role") VALUES ($1, $2, $3, 'TO')`,
        [randomUUID(), messageId, handle],
      );
    }

    await global.testDataSource.query(
      `INSERT INTO ${SCHEMA}."calendarEventParticipant" ("id", "calendarEventId", "handle") VALUES ($1, $2, $3)`,
      [randomUUID(), calendarEventId, JANE_ALIAS],
    );
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."messageParticipant" WHERE "messageId" = $1`,
      [messageId],
    );
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."calendarEventParticipant" WHERE "calendarEventId" = $1`,
      [calendarEventId],
    );
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."message" WHERE "id" = $1`,
      [messageId],
    );
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."messageThread" WHERE "id" = $1`,
      [messageThreadId],
    );
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."calendarEvent" WHERE "id" = $1`,
      [calendarEventId],
    );
    await setAccountHandleAliases(JANE_ACCOUNT_HANDLE, []);
    await setAccountHandleAliases(TIM_ACCOUNT_HANDLE, []);
  });

  it('links unlinked participants on a member email, account handle or alias, and leaves shared aliases unlinked', async () => {
    const command =
      getAppProviderByClassName<LinkParticipantsToWorkspaceMemberHandlesCommand>(
        'LinkParticipantsToWorkspaceMemberHandlesCommand',
      );
    const runOnWorkspaceArgs = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      options: {},
      index: 0,
      total: 1,
      dataSource: global.testDataSource,
    };

    await command.runOnWorkspace({
      ...runOnWorkspaceArgs,
      options: { dryRun: true },
    });

    expect(Object.values(await readMessageParticipants())).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);

    await command.runOnWorkspace(runOnWorkspaceArgs);

    expect(await readMessageParticipants()).toEqual({
      'Jane.Austen@apple.dev': WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      [JANE_ACCOUNT_HANDLE]: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      [JANE_ALIAS]: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      [SHARED_ALIAS]: null,
      [EXTERNAL_HANDLE]: null,
    });
    expect(
      await readWorkspaceMemberIdByHandle({
        tableName: 'calendarEventParticipant',
        sourceColumnName: 'calendarEventId',
        sourceId: calendarEventId,
      }),
    ).toEqual({ [JANE_ALIAS]: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE });
  });
});
