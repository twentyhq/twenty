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
  workspaceApplicationId: string;
  workspaceApplicationUniversalIdentifier: string;
};

type WorkspaceOverride = {
  isActive?: boolean;
  isVisible?: boolean;
  position?: number;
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
          "otherApplication"."id" AS "otherApplicationId",
          "workspaceApplication"."id" AS "workspaceApplicationId",
          "workspaceApplication"."universalIdentifier" AS "workspaceApplicationUniversalIdentifier"
        FROM "core"."view" AS "view"
        JOIN "core"."workspace" AS "workspace"
          ON "workspace"."id" = "view"."workspaceId"
        JOIN "core"."application" AS "workspaceApplication"
          ON "workspaceApplication"."id" = "workspace"."workspaceCustomApplicationId"
        JOIN "core"."application" AS "otherApplication"
          ON "otherApplication"."workspaceId" = "view"."workspaceId"
          AND "otherApplication"."id" <> "view"."applicationId"
        WHERE "view"."applicationId" <> "workspace"."workspaceCustomApplicationId"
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
    isVisible = true,
    position = 0,
    overrides = null,
  }: {
    fieldValue: string;
    createdAt: string;
    applicationId?: string;
    isActive?: boolean;
    isVisible?: boolean;
    position?: number;
    overrides?: Record<string, WorkspaceOverride> | null;
  }): Promise<string> => {
    const id = v4();

    await queryRunner.query(
      `INSERT INTO "core"."viewGroup"
        ("id", "universalIdentifier", "workspaceId", "viewId", "applicationId", "fieldValue", "createdAt", "isActive", "overrides", "isVisible", "position")
        VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        view.workspaceId,
        view.id,
        applicationId,
        fieldValue,
        createdAt,
        isActive,
        overrides,
        isVisible,
        position,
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

  const findOverrides = async (
    id: string,
  ): Promise<Record<string, WorkspaceOverride> | null> => {
    const [{ overrides }]: {
      overrides: Record<string, WorkspaceOverride> | null;
    }[] = await queryRunner.query(
      'SELECT "overrides" FROM "core"."viewGroup" WHERE "id" = $1',
      [id],
    );

    return overrides;
  };

  it("carries the workspace's position and visibility to the kept group", async () => {
    const hiddenKeptId = await insertViewGroup({
      fieldValue: 'HIDDEN',
      createdAt: '2026-01-01T00:00:00Z',
      position: 2,
    });

    await insertViewGroup({
      fieldValue: 'HIDDEN',
      createdAt: '2026-01-02T00:00:00Z',
      applicationId: view.workspaceApplicationId,
      isVisible: false,
      position: 7,
    });

    const unchangedKeptId = await insertViewGroup({
      fieldValue: 'UNCHANGED',
      createdAt: '2026-01-01T00:00:00Z',
      position: 3,
    });

    await insertViewGroup({
      fieldValue: 'UNCHANGED',
      createdAt: '2026-01-02T00:00:00Z',
      applicationId: view.workspaceApplicationId,
      position: 3,
    });

    const alreadyCustomizedKeptId = await insertViewGroup({
      fieldValue: 'CUSTOMIZED',
      createdAt: '2026-01-01T00:00:00Z',
      overrides: {
        [view.workspaceApplicationUniversalIdentifier]: { position: 1 },
      },
    });

    await insertViewGroup({
      fieldValue: 'CUSTOMIZED',
      createdAt: '2026-01-02T00:00:00Z',
      applicationId: view.workspaceApplicationId,
      isVisible: false,
      position: 9,
    });

    await command.runDataMigration(queryRunner);

    expect(await findOverrides(hiddenKeptId)).toEqual({
      [view.workspaceApplicationUniversalIdentifier]: {
        isVisible: false,
        position: 7,
      },
    });
    expect(await findOverrides(unchangedKeptId)).toBeNull();
    expect(await findOverrides(alreadyCustomizedKeptId)).toEqual({
      [view.workspaceApplicationUniversalIdentifier]: {
        isVisible: false,
        position: 1,
      },
    });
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
    const activeViewGroupId = await insertViewGroup({
      fieldValue: 'REGROUPED',
      createdAt: '2026-01-01T00:00:00Z',
      applicationId: view.otherApplicationId,
    });

    await command.runDataMigration(queryRunner);

    expect(
      await findRemainingIds([
        deactivatedByOverrideId,
        deactivatedId,
        activeViewGroupId,
      ]),
    ).toEqual(
      [deactivatedByOverrideId, deactivatedId, activeViewGroupId].sort(),
    );
  });
});
