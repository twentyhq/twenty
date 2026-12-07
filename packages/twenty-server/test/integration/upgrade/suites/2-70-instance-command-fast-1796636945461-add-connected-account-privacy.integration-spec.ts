import { ConnectedAccountProvider } from 'twenty-shared/types';
import { type QueryRunner } from 'typeorm';
import { v4 } from 'uuid';

import { AddConnectedAccountPrivacyFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-instance-command-fast-1796636945461-add-connected-account-privacy';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

jest.useRealTimers();

type PrivacyColumns = {
  scope?: string;
  isPrivate?: boolean;
  userWorkspaceId?: string;
  createdByUserWorkspaceId?: string;
};

const { JANE, TIM } = USER_WORKSPACE_DATA_SEED_IDS;

describe('2-70 instance command 1796636945461 - add connected account privacy (integration)', () => {
  const addPrivacyCommand = new AddConnectedAccountPrivacyFastInstanceCommand();
  let queryRunner: QueryRunner;

  const insertConnectedAccount = async (
    columns: PrivacyColumns,
  ): Promise<string> => {
    const id = v4();
    const columnNames = Object.keys(columns);

    await queryRunner.query(
      `INSERT INTO "core"."connectedAccount"
         ("id", "handle", "provider", "workspaceId"${columnNames.map((name) => `, "${name}"`).join('')})
       VALUES ($1, $2, $3, $4${columnNames.map((_, index) => `, $${index + 5}`).join('')})`,
      [
        id,
        `${id}@connected-account-privacy.test`,
        ConnectedAccountProvider.GOOGLE,
        SEED_APPLE_WORKSPACE_ID,
        ...Object.values(columns),
      ],
    );

    return id;
  };

  const findPrivacyColumns = async (id: string): Promise<PrivacyColumns> => {
    const [row] = await queryRunner.query(
      `SELECT "scope", "isPrivate", "userWorkspaceId", "createdByUserWorkspaceId"
         FROM "core"."connectedAccount" WHERE "id" = $1`,
      [id],
    );

    return row;
  };

  beforeEach(async () => {
    queryRunner = globalThis.testDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
  });

  afterEach(async () => {
    await queryRunner.rollbackTransaction();
    await queryRunner.release();
  });

  it('mirrors writes from either release into the other columns', async () => {
    const legacyWriteId = await insertConnectedAccount({
      scope: 'WORKSPACE',
      userWorkspaceId: JANE,
    });
    const privacyWriteId = await insertConnectedAccount({
      isPrivate: false,
      createdByUserWorkspaceId: JANE,
    });
    const defaultWriteId = await insertConnectedAccount({
      userWorkspaceId: JANE,
    });

    const sharedByJane = {
      scope: 'WORKSPACE',
      isPrivate: false,
      userWorkspaceId: JANE,
      createdByUserWorkspaceId: JANE,
    };

    expect(await findPrivacyColumns(legacyWriteId)).toEqual(sharedByJane);
    expect(await findPrivacyColumns(privacyWriteId)).toEqual(sharedByJane);
    expect(await findPrivacyColumns(defaultWriteId)).toEqual({
      ...sharedByJane,
      scope: 'USER',
      isPrivate: true,
    });

    await queryRunner.query(
      `UPDATE "core"."connectedAccount" SET "scope" = 'USER', "userWorkspaceId" = $2 WHERE "id" = $1`,
      [legacyWriteId, TIM],
    );
    await queryRunner.query(
      `UPDATE "core"."connectedAccount" SET "isPrivate" = true, "createdByUserWorkspaceId" = $2 WHERE "id" = $1`,
      [privacyWriteId, TIM],
    );

    const privateToTim = {
      scope: 'USER',
      isPrivate: true,
      userWorkspaceId: TIM,
      createdByUserWorkspaceId: TIM,
    };

    expect(await findPrivacyColumns(legacyWriteId)).toEqual(privateToTim);
    expect(await findPrivacyColumns(privacyWriteId)).toEqual(privateToTim);
  });

  it('copies the scope and owner of accounts created before the upgrade', async () => {
    await addPrivacyCommand.down(queryRunner);

    const userAccountId = await insertConnectedAccount({
      scope: 'USER',
      userWorkspaceId: JANE,
    });
    const workspaceAccountId = await insertConnectedAccount({
      scope: 'WORKSPACE',
      userWorkspaceId: TIM,
    });

    await addPrivacyCommand.up(queryRunner);

    expect(await findPrivacyColumns(userAccountId)).toEqual({
      scope: 'USER',
      isPrivate: true,
      userWorkspaceId: JANE,
      createdByUserWorkspaceId: JANE,
    });
    expect(await findPrivacyColumns(workspaceAccountId)).toEqual({
      scope: 'WORKSPACE',
      isPrivate: false,
      userWorkspaceId: TIM,
      createdByUserWorkspaceId: TIM,
    });
  });

  it('restores the previous schema on down', async () => {
    await addPrivacyCommand.down(queryRunner);

    const columns = await queryRunner.query(
      `SELECT column_name AS "columnName", column_default AS "columnDefault"
         FROM information_schema.columns
        WHERE table_schema = 'core' AND table_name = 'connectedAccount'
          AND column_name IN ('scope', 'isPrivate', 'createdByUserWorkspaceId')`,
    );
    const syncTriggers = await queryRunner.query(
      `SELECT 1 FROM pg_trigger WHERE tgname = 'syncConnectedAccountPrivacy'`,
    );

    expect(columns).toEqual([
      { columnName: 'scope', columnDefault: "'USER'::character varying" },
    ]);
    expect(syncTriggers).toEqual([]);
  });
});
