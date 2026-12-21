import { randomUUID } from 'node:crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type IndexParticipantHandlesCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797860672126-index-participant-handles.command';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('2-75 workspace command - index participant handles (integration)', () => {
  const workspaceId = randomUUID();
  const schema = getWorkspaceSchemaName(workspaceId);

  const runUpgrade = (dryRun = false) =>
    getAppProviderByClassName<IndexParticipantHandlesCommand>(
      'IndexParticipantHandlesCommand',
    ).runOnWorkspace({
      workspaceId,
      dataSource: global.testDataSource,
      options: { dryRun },
      index: 0,
      total: 1,
    });

  const readIndexes = (schemaName = schema) =>
    global.testDataSource.query(
      `SELECT i.indexrelid AS oid, t.relname AS "tableName", i.indisvalid AS valid,
              pg_get_expr(i.indexprs, i.indrelid) AS expression
       FROM pg_index i
       JOIN pg_class t ON t.oid = i.indrelid
       WHERE i.indrelid IN (to_regclass($1), to_regclass($2))
         AND i.indexprs IS NOT NULL
       ORDER BY t.relname`,
      [
        `${schemaName}."messageParticipant"`,
        `${schemaName}."calendarEventParticipant"`,
      ],
    );

  const expectedIndexes = [
    'calendarEventParticipant',
    'messageParticipant',
  ].map((tableName) =>
    expect.objectContaining({
      tableName,
      valid: true,
      expression: 'lower(handle)',
    }),
  );

  beforeAll(async () => {
    await global.testDataSource.query(`CREATE SCHEMA ${schema}`);
    await global.testDataSource.query(
      `CREATE TABLE ${schema}."messageParticipant" (handle text)`,
    );
    await global.testDataSource.query(
      `CREATE TABLE ${schema}."calendarEventParticipant" (handle text)`,
    );
    await global.testDataSource.query(
      `INSERT INTO ${schema}."messageParticipant" VALUES ('Jane@example.com'), ('jane@example.com')`,
    );
  });

  afterAll(async () => {
    await global.testDataSource.query(`DROP SCHEMA ${schema} CASCADE`);
  });

  it('provisions both indexes on a freshly seeded workspace', async () => {
    expect(
      await readIndexes(getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)),
    ).toEqual(expectedIndexes);
  });

  it('leaves both tables alone on a dry run', async () => {
    await runUpgrade(true);

    expect(await readIndexes()).toEqual([]);
  });

  it('repairs a failed concurrent build, creates the missing index and preserves both on retry', async () => {
    // A uniqueness violation leaves the same invalid index as an interrupted build.
    await expect(
      global.testDataSource.query(
        `CREATE UNIQUE INDEX CONCURRENTLY "IDX_messageParticipant_lower_handle"
         ON ${schema}."messageParticipant" (LOWER(handle))`,
      ),
    ).rejects.toMatchObject({ code: '23505' });
    expect(await readIndexes()).toEqual([
      expect.objectContaining({ valid: false }),
    ]);

    await runUpgrade();

    const indexes = await readIndexes();

    expect(indexes).toEqual(expectedIndexes);

    await runUpgrade();

    expect(await readIndexes()).toEqual(indexes);
  });
});
