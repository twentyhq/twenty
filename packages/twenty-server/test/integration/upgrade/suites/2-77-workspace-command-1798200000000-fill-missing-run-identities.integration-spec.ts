import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type DataSource } from 'typeorm';

import { type FillMissingRunIdentitiesCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798200000000-fill-missing-run-identities.command';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_EMPTY_WORKSPACE_3_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const buildMemberIdentity = (workspaceMemberId: string) => ({
  authority: { type: 'workspaceMember', workspaceMemberId },
  limits: [],
});

describe('2-77 fill missing run identities (integration)', () => {
  let coreWorkflowId: string;

  const insertRun = async (run: {
    status: string;
    createdBySource: string;
    createdByWorkspaceMemberId: string | null;
    state: object;
  }): Promise<string> => {
    const [{ id }] = await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."workflowRun"
         (name, "coreWorkflowId", status, "createdBySource", "createdByWorkspaceMemberId", state)
       VALUES ('Legacy run', $1, $2, $3, $4, $5)
       RETURNING id`,
      [
        coreWorkflowId,
        run.status,
        run.createdBySource,
        run.createdByWorkspaceMemberId,
        JSON.stringify(run.state),
      ],
    );

    return id;
  };

  const runCommand = (workspaceId: string) =>
    getAppProviderByClassName<FillMissingRunIdentitiesCommand>(
      'FillMissingRunIdentitiesCommand',
    ).runOnWorkspace({
      workspaceId,
      options: {},
      dataSource: getAppProviderByClassName<DataSource>('DataSource'),
      index: 0,
      total: 1,
    });

  beforeAll(async () => {
    ({ coreWorkflowId } = await createCoreWorkflow({ name: 'Legacy runs' }));
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."workflowRun" WHERE "coreWorkflowId" = $1`,
      [coreWorkflowId],
    );
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
  });

  it('stores who unfinished runs act as, and leaves the others alone', async () => {
    const manual = {
      createdBySource: 'MANUAL',
      createdByWorkspaceMemberId: JONY,
    };
    const automatic = {
      createdBySource: 'WORKFLOW',
      createdByWorkspaceMemberId: null,
    };
    const expectedIdentityByRunId = new Map([
      [
        await insertRun({ ...manual, status: 'RUNNING', state: {} }),
        buildMemberIdentity(JONY),
      ],
      [
        await insertRun({ ...automatic, status: 'ENQUEUED', state: {} }),
        buildMemberIdentity(JANE),
      ],
      [await insertRun({ ...automatic, status: 'COMPLETED', state: {} }), null],
      [
        await insertRun({
          ...automatic,
          status: 'RUNNING',
          state: { identity: buildMemberIdentity(JONY) },
        }),
        buildMemberIdentity(JONY),
      ],
    ]);

    await runCommand(SEED_APPLE_WORKSPACE_ID);

    const runs = await global.testDataSource.query(
      `SELECT id, state->'identity' AS identity FROM "${SCHEMA}"."workflowRun" WHERE "coreWorkflowId" = $1`,
      [coreWorkflowId],
    );

    expect(
      new Map(
        runs.map(({ id, identity }: { id: string; identity: unknown }) => [
          id,
          identity,
        ]),
      ),
    ).toEqual(expectedIdentityByRunId);
  });

  it('skips a workspace without a schema', async () => {
    await expect(
      runCommand(SEED_EMPTY_WORKSPACE_3_ID),
    ).resolves.toBeUndefined();
  });
});
