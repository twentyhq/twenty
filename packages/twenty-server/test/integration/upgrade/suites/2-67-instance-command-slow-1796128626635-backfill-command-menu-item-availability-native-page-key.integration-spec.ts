import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type DataSource, type QueryRunner } from 'typeorm';

import { AddCommandMenuItemAvailabilityNativePageKeyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796128625635-add-command-menu-item-availability-native-page-key';
import { BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-slow-1796128626635-backfill-command-menu-item-availability-native-page-key';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const AUTHOR = 'f9bf8ba5-3329-4569-85a2-0d1f55ec8b3a';

type ScopeRow = { old: string | null; new: string | null };

describe('2-67 instance commands 1796128625635 and 1796128626635 - add and backfill command menu item availabilityNativePageKey (integration)', () => {
  const fastCommand =
    new AddCommandMenuItemAvailabilityNativePageKeyFastInstanceCommand();
  let slowCommand: BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand;
  let queryRunner: QueryRunner;

  const findScope = async (id: string): Promise<ScopeRow> => {
    const [row] = await queryRunner.query(
      `SELECT "availabilityCoreObjectName" AS "old", "availabilityNativePageKey" AS "new"
        FROM "core"."commandMenuItem" WHERE id = $1`,
      [id],
    );

    return row;
  };

  const findOverrides = async (id: string): Promise<unknown> => {
    const [row] = await queryRunner.query(
      'SELECT overrides FROM "core"."commandMenuItem" WHERE id = $1',
      [id],
    );

    return row.overrides;
  };

  const findItemIds = async (
    coreObjectName: 'workflow' | null,
  ): Promise<string[]> => {
    const rows: { id: string }[] = await queryRunner.query(
      `SELECT id FROM "core"."commandMenuItem"
        WHERE "workspaceId" = $1 AND "availabilityCoreObjectName" IS NOT DISTINCT FROM $2
        ORDER BY id`,
      [SEED_APPLE_WORKSPACE_ID, coreObjectName],
    );

    return rows.map(({ id }) => id);
  };

  const insertCopy = async ({
    sourceId,
    old,
    new: nativePageKey,
  }: ScopeRow & { sourceId: string }): Promise<string> => {
    const [{ id }] = await queryRunner.query(
      `INSERT INTO "core"."commandMenuItem"
        SELECT (jsonb_populate_record(NULL::"core"."commandMenuItem", to_jsonb(c) || jsonb_build_object(
          'id', gen_random_uuid(), 'universalIdentifier', gen_random_uuid(),
          'availabilityCoreObjectName', $2::text, 'availabilityNativePageKey', $3::text))).*
        FROM "core"."commandMenuItem" c WHERE c.id = $1
        RETURNING id`,
      [sourceId, old, nativePageKey],
    );

    return id;
  };

  const runBackfill = () =>
    slowCommand.runDataMigration(queryRunner.manager as unknown as DataSource);

  beforeAll(() => {
    slowCommand =
      new BackfillCommandMenuItemAvailabilityNativePageKeySlowInstanceCommand(
        getAppProviderByClassName<WorkspaceCacheService>(
          'WorkspaceCacheService',
        ),
      );
  });

  beforeEach(async () => {
    queryRunner = globalThis.testDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    await slowCommand.down(queryRunner);
    await fastCommand.down(queryRunner);
    await fastCommand.up(queryRunner);
    await fastCommand.up(queryRunner);
  });

  afterEach(async () => {
    await queryRunner.rollbackTransaction();
    await queryRunner.release();
  });

  it('backfills workflow-scoped items and copies the scope in overrides, idempotently', async () => {
    const [legacyId, authoredId] = await findItemIds('workflow');
    const [unscopedId] = await findItemIds(null);

    await queryRunner.query(
      'UPDATE "core"."commandMenuItem" SET overrides = $2::jsonb WHERE id = $1',
      [legacyId, JSON.stringify({ availabilityCoreObjectName: 'workflow' })],
    );
    await queryRunner.query(
      'UPDATE "core"."commandMenuItem" SET overrides = $2::jsonb WHERE id = $1',
      [
        authoredId,
        JSON.stringify({ [AUTHOR]: { availabilityCoreObjectName: null } }),
      ],
    );

    await runBackfill();
    await runBackfill();

    expect(await findScope(legacyId)).toEqual({
      old: 'workflow',
      new: 'workflows',
    });
    expect(await findScope(unscopedId)).toEqual({ old: null, new: null });
    expect(await findOverrides(legacyId)).toEqual({
      availabilityCoreObjectName: 'workflow',
      availabilityNativePageKey: 'workflows',
    });
    expect(await findOverrides(authoredId)).toEqual({
      [AUTHOR]: {
        availabilityCoreObjectName: null,
        availabilityNativePageKey: null,
      },
    });
  });

  it('normalizes the native page keys a later release wrote into the old column', async () => {
    const [workflowsId, agentsId, untouchedId] = await findItemIds('workflow');

    await fastCommand.down(queryRunner);
    await queryRunner.query(
      `UPDATE "core"."commandMenuItem" SET "availabilityCoreObjectName" = 'workflows' WHERE id = $1`,
      [workflowsId],
    );
    await queryRunner.query(
      `UPDATE "core"."commandMenuItem" SET "availabilityCoreObjectName" = 'agents' WHERE id = $1`,
      [agentsId],
    );
    await fastCommand.up(queryRunner);
    await queryRunner.query(
      'UPDATE "core"."commandMenuItem" SET label = label WHERE id = $1',
      [untouchedId],
    );

    expect(await findScope(untouchedId)).toEqual({
      old: 'workflow',
      new: 'workflows',
    });

    await runBackfill();

    expect(await findScope(workflowsId)).toEqual({
      old: 'workflow',
      new: 'workflows',
    });
    expect(await findScope(agentsId)).toEqual({ old: null, new: 'agents' });
  });

  it('keeps both columns in sync whichever one a release writes', async () => {
    const [workflowId] = await findItemIds('workflow');

    const oldWriterId = await insertCopy({
      sourceId: workflowId,
      old: 'workflow',
      new: null,
    });
    const newWriterId = await insertCopy({
      sourceId: workflowId,
      old: null,
      new: 'agents',
    });

    expect(await findScope(oldWriterId)).toEqual({
      old: 'workflow',
      new: 'workflows',
    });
    expect(await findScope(newWriterId)).toEqual({ old: null, new: 'agents' });
    expect(
      await findScope(
        await insertCopy({
          sourceId: workflowId,
          old: 'workflow',
          new: 'agents',
        }),
      ),
    ).toEqual({ old: null, new: 'agents' });

    await queryRunner.query(
      'UPDATE "core"."commandMenuItem" SET "availabilityCoreObjectName" = NULL WHERE id = $1',
      [oldWriterId],
    );
    await queryRunner.query(
      `UPDATE "core"."commandMenuItem" SET "availabilityNativePageKey" = 'workflows' WHERE id = $1`,
      [newWriterId],
    );

    expect(await findScope(oldWriterId)).toEqual({ old: null, new: null });
    expect(await findScope(newWriterId)).toEqual({
      old: 'workflow',
      new: 'workflows',
    });

    await queryRunner.query(
      `UPDATE "core"."commandMenuItem" SET "availabilityCoreObjectName" = 'workflows' WHERE id = $1`,
      [oldWriterId],
    );

    expect(await findScope(oldWriterId)).toEqual({
      old: 'workflow',
      new: 'workflows',
    });

    const [{ id: objectMetadataId }] = await queryRunner.query(
      'SELECT id FROM "core"."objectMetadata" WHERE "workspaceId" = $1 LIMIT 1',
      [SEED_APPLE_WORKSPACE_ID],
    );

    await queryRunner.query(
      'UPDATE "core"."commandMenuItem" SET "availabilityObjectMetadataId" = $2 WHERE id = $1',
      [oldWriterId, objectMetadataId],
    );

    expect(await findScope(oldWriterId)).toEqual({ old: null, new: null });
  });

  it('keeps the override scope keys in sync whichever one a release writes', async () => {
    const [workflowId] = await findItemIds('workflow');

    await queryRunner.query(
      'UPDATE "core"."commandMenuItem" SET overrides = $2::jsonb WHERE id = $1',
      [
        workflowId,
        JSON.stringify({
          [AUTHOR]: { isPinned: true, availabilityCoreObjectName: 'workflow' },
        }),
      ],
    );

    expect(await findOverrides(workflowId)).toEqual({
      [AUTHOR]: {
        isPinned: true,
        availabilityCoreObjectName: 'workflow',
        availabilityNativePageKey: 'workflows',
      },
    });

    await queryRunner.query(
      `UPDATE "core"."commandMenuItem"
        SET overrides = jsonb_set(overrides, ARRAY[$2, 'availabilityNativePageKey'], '"agents"'::jsonb)
        WHERE id = $1`,
      [workflowId, AUTHOR],
    );

    expect(await findOverrides(workflowId)).toEqual({
      [AUTHOR]: {
        isPinned: true,
        availabilityCoreObjectName: null,
        availabilityNativePageKey: 'agents',
      },
    });

    await queryRunner.query(
      `UPDATE "core"."commandMenuItem"
        SET overrides = overrides #- ARRAY[$2, 'availabilityCoreObjectName']
        WHERE id = $1`,
      [workflowId, AUTHOR],
    );

    expect(await findOverrides(workflowId)).toEqual({
      [AUTHOR]: { isPinned: true },
    });
  });

  it('removes the column, the trigger and the copied overrides on down', async () => {
    const [legacyId] = await findItemIds('workflow');

    await queryRunner.query(
      'UPDATE "core"."commandMenuItem" SET overrides = $2::jsonb WHERE id = $1',
      [legacyId, JSON.stringify({ availabilityCoreObjectName: 'workflow' })],
    );
    await runBackfill();
    await slowCommand.down(queryRunner);
    await fastCommand.down(queryRunner);

    expect(await findOverrides(legacyId)).toEqual({
      availabilityCoreObjectName: 'workflow',
    });
    expect(
      await queryRunner.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'core' AND table_name = 'commandMenuItem'
            AND column_name = 'availabilityNativePageKey'`,
      ),
    ).toEqual([]);
    expect(
      await queryRunner.query(
        `SELECT tgname FROM pg_trigger
          WHERE tgrelid = '"core"."commandMenuItem"'::regclass
            AND tgname = 'syncCommandMenuItemAvailabilityNativePageKey'`,
      ),
    ).toEqual([]);
  });
});
