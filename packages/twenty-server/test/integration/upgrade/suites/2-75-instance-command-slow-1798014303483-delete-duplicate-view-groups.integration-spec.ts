import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type QueryRunner } from 'typeorm';
import { v4 } from 'uuid';

import { DeleteDuplicateViewGroupsSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-instance-command-slow-1798014303483-delete-duplicate-view-groups';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.useRealTimers();

type ViewRow = {
  id: string;
  workspaceId: string;
  applicationId: string;
  otherApplicationId: string;
};

describe('2-75 slow instance command 1798014303483 - delete duplicate view groups (integration)', () => {
  let command: DeleteDuplicateViewGroupsSlowInstanceCommand;
  let queryRunner: QueryRunner;
  let view: ViewRow;

  beforeAll(() => {
    command = new DeleteDuplicateViewGroupsSlowInstanceCommand(
      getAppProviderByClassName<WorkspaceCacheService>('WorkspaceCacheService'),
    );
  });

  beforeEach(async () => {
    queryRunner = globalThis.testDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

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
    isActive = true,
    overrides = null,
  }: {
    fieldValue: string;
    createdAt: string;
    applicationId?: string;
    isActive?: boolean;
    overrides?: Record<string, { isActive: boolean }> | null;
  }): Promise<string> => {
    const id = v4();

    await queryRunner.query(
      `INSERT INTO "core"."viewGroup"
        ("id", "universalIdentifier", "workspaceId", "viewId", "applicationId", "fieldValue", "createdAt", "isActive", "overrides")
        VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        view.workspaceId,
        view.id,
        applicationId,
        fieldValue,
        createdAt,
        isActive,
        overrides,
      ],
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

  it('keeps one group per value, the declared one first', async () => {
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

    await command.runDataMigration(queryRunner);

    expect(
      await findRemainingIds([
        generatedId,
        declaredId,
        ownedByViewApplicationId,
        ownedByOtherApplicationId,
        uniqueId,
      ]),
    ).toEqual([declaredId, ownedByViewApplicationId, uniqueId].sort());
  });

  it('leaves inactive groups and the active group sharing their value', async () => {
    const deactivatedByOverrideId = await insertViewGroup({
      fieldValue: 'REGROUPED',
      createdAt: '2026-01-02T00:00:00Z',
      overrides: { [v4()]: { isActive: false } },
    });
    const deactivatedId = await insertViewGroup({
      fieldValue: 'REGROUPED',
      createdAt: '2026-01-03T00:00:00Z',
      isActive: false,
    });
    const workspaceId = await insertViewGroup({
      fieldValue: 'REGROUPED',
      createdAt: '2026-01-01T00:00:00Z',
      applicationId: view.otherApplicationId,
    });

    await command.runDataMigration(queryRunner);

    expect(
      await findRemainingIds([
        deactivatedByOverrideId,
        deactivatedId,
        workspaceId,
      ]),
    ).toEqual([deactivatedByOverrideId, deactivatedId, workspaceId].sort());
  });
});
