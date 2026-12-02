import { type QueryRunner } from 'typeorm';
import { v4 } from 'uuid';

import { RelaxLogicFunctionRuntimeFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-instance-command-fast-1796215820355-relax-logic-function-runtime';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.useRealTimers();

describe('2-67 instance command 1796215820355 - relax logic function runtime (integration)', () => {
  const relaxRuntimeCommand =
    new RelaxLogicFunctionRuntimeFastInstanceCommand();
  let queryRunner: QueryRunner;

  const insertLogicFunctionWithoutRuntime = async (): Promise<string> => {
    const id = v4();
    const [{ id: applicationId }] = await queryRunner.query(
      `SELECT "id" FROM "core"."application" WHERE "workspaceId" = $1 LIMIT 1`,
      [SEED_APPLE_WORKSPACE_ID],
    );

    await queryRunner.query(
      `INSERT INTO "core"."logicFunction"
         ("id", "universalIdentifier", "applicationId", "workspaceId", "name",
          "handlerName", "sourceHandlerPath", "builtHandlerPath")
       VALUES ($1, $2, $3, $4, 'Relax runtime', 'main', 'src/index.ts', 'src/index.mjs')`,
      [id, v4(), applicationId, SEED_APPLE_WORKSPACE_ID],
    );

    return id;
  };

  const findRuntime = async (id: string): Promise<string | null> => {
    const [{ runtime }] = await queryRunner.query(
      `SELECT "runtime" FROM "core"."logicFunction" WHERE "id" = $1`,
      [id],
    );

    return runtime;
  };

  const findRuntimeColumns = () =>
    queryRunner.query(
      `SELECT column_default AS "columnDefault", is_nullable AS "isNullable"
         FROM information_schema.columns
        WHERE table_schema = 'core' AND table_name = 'logicFunction'
          AND column_name = 'runtime'`,
    );

  beforeEach(async () => {
    queryRunner = globalThis.testDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    await relaxRuntimeCommand.down(queryRunner);
  });

  afterEach(async () => {
    await queryRunner.rollbackTransaction();
    await queryRunner.release();
  });

  it('leaves runtime nullable without a default', async () => {
    await relaxRuntimeCommand.up(queryRunner);

    expect(await findRuntimeColumns()).toEqual([
      { columnDefault: null, isNullable: 'YES' },
    ]);
  });

  it('accepts logic functions inserted without a runtime', async () => {
    await relaxRuntimeCommand.up(queryRunner);

    const logicFunctionId = await insertLogicFunctionWithoutRuntime();

    expect(await findRuntime(logicFunctionId)).toBeNull();
  });

  it('fills runtime and restores the default and NOT NULL on down', async () => {
    await relaxRuntimeCommand.up(queryRunner);

    const logicFunctionId = await insertLogicFunctionWithoutRuntime();

    await relaxRuntimeCommand.down(queryRunner);

    expect(await findRuntime(logicFunctionId)).toBe('nodejs26.x');
    expect(await findRuntimeColumns()).toEqual([
      { columnDefault: "'nodejs26.x'::character varying", isNullable: 'NO' },
    ]);
  });
});
