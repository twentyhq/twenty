import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type DataSource, type QueryRunner } from 'typeorm';
import { v4 } from 'uuid';

import { AddViewGroupFieldValueUniqueConstraintSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-instance-command-slow-1797370885000-add-view-group-field-value-unique-constraint';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.useRealTimers();

type ViewRow = {
  id: string;
  workspaceId: string;
  applicationId: string;
  otherApplicationId: string;
};

describe('2-73 slow instance command 1797370885000 - view group field value unique constraint (integration)', () => {
  let command: AddViewGroupFieldValueUniqueConstraintSlowInstanceCommand;
  let queryRunner: QueryRunner;
  let view: ViewRow;

  beforeAll(() => {
    command = new AddViewGroupFieldValueUniqueConstraintSlowInstanceCommand(
      getAppProviderByClassName<WorkspaceCacheService>('WorkspaceCacheService'),
    );
  });

  beforeEach(async () => {
    queryRunner = globalThis.testDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    await command.down(queryRunner);

    [view] = await queryRunner.query(
      `SELECT "view"."id", "view"."workspaceId", "view"."applicationId",
          "otherApplication"."id" AS "otherApplicationId"
        FROM "core"."view" AS "view"
        JOIN "core"."application" AS "otherApplication"
          ON "otherApplication"."workspaceId" = "view"."workspaceId"
          AND "otherApplication"."id" <> "view"."applicationId"
        LIMIT 1`,
    );
  });

  afterEach(async () => {
    await queryRunner.rollbackTransaction();
    await queryRunner.release();
  });

  const insertViewGroup = async ({
    fieldValue,
    createdAt,
    applicationId = view.applicationId,
  }: {
    fieldValue: string;
    createdAt: string;
    applicationId?: string;
  }): Promise<string> => {
    const id = v4();

    await queryRunner.query(
      `INSERT INTO "core"."viewGroup"
        ("id", "universalIdentifier", "workspaceId", "viewId", "applicationId", "fieldValue", "createdAt")
        VALUES ($1, $1, $2, $3, $4, $5, $6)`,
      [id, view.workspaceId, view.id, applicationId, fieldValue, createdAt],
    );

    return id;
  };

  const findRemainingIds = async (ids: string[]): Promise<string[]> => {
    const rows: { id: string }[] = await queryRunner.query(
      'SELECT "id" FROM "core"."viewGroup" WHERE "id" = ANY($1)',
      [ids],
    );

    return rows.map(({ id }) => id).sort();
  };

  it('keeps one group per value, the declared one first, then enforces uniqueness', async () => {
    const generatedId = await insertViewGroup({
      fieldValue: 'SAME_OWNER',
      createdAt: '2026-01-01T00:00:00Z',
    });
    const declaredId = await insertViewGroup({
      fieldValue: 'SAME_OWNER',
      createdAt: '2026-01-02T00:00:00Z',
    });
    const ownedByViewApplicationId = await insertViewGroup({
      fieldValue: 'OTHER_OWNER',
      createdAt: '2026-01-01T00:00:00Z',
    });
    const ownedByOtherApplicationId = await insertViewGroup({
      fieldValue: 'OTHER_OWNER',
      createdAt: '2026-01-02T00:00:00Z',
      applicationId: view.otherApplicationId,
    });
    const uniqueId = await insertViewGroup({
      fieldValue: 'UNIQUE',
      createdAt: '2026-01-01T00:00:00Z',
    });

    await command.runDataMigration(queryRunner as unknown as DataSource);

    expect(
      await findRemainingIds([
        generatedId,
        declaredId,
        ownedByViewApplicationId,
        ownedByOtherApplicationId,
        uniqueId,
      ]),
    ).toEqual([declaredId, ownedByViewApplicationId, uniqueId].sort());

    await command.up(queryRunner);
    await insertViewGroup({
      fieldValue: 'UNIQUE',
      createdAt: '2026-01-03T00:00:00Z',
    });

    await expect(
      queryRunner.query('SET CONSTRAINTS ALL IMMEDIATE'),
    ).rejects.toThrow('IDX_VIEW_GROUP_VIEW_ID_FIELD_VALUE_UNIQUE');
  });
});
