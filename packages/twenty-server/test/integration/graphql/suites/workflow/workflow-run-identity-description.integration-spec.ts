import request from 'supertest';
import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { isDefined } from 'twenty-shared/utils';

import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const JONY_IDENTITY: RunIdentity = {
  authority: {
    type: 'workspaceMember',
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
  },
  limits: [],
};

const queryAsJane = async ({
  query,
  variables,
}: {
  query: string;
  variables: object;
}) => {
  const { body } = await request(`http://localhost:${APP_PORT}`)
    .post('/graphql')
    .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
    .send({ query, variables });

  expect(body.errors).toBeUndefined();

  return body.data;
};

describe('Who a workflow and its runs act as, for the reader (e2e)', () => {
  let coreWorkflowId: string;

  const findRunsAs = async () =>
    (
      await queryAsJane({
        query: `query ($coreWorkflowId: UUID!) {
          coreWorkflowById(coreWorkflowId: $coreWorkflowId) {
            runsAs { type workspaceMemberId name isAvailable }
          }
        }`,
        variables: { coreWorkflowId },
      })
    ).coreWorkflowById.runsAs;

  const setRunAs = async (runAs: RunIdentity | null) => {
    await global.testDataSource.query(
      `UPDATE core."workflow" SET "runAs" = $2::jsonb WHERE id = $1`,
      [coreWorkflowId, isDefined(runAs) ? JSON.stringify(runAs) : null],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);
  };

  beforeAll(async () => {
    ({ coreWorkflowId } = await createCoreWorkflow({ name: 'Who runs it' }));
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."workflowRun" WHERE "coreWorkflowId" = $1`,
      [coreWorkflowId],
    );
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
  });

  it('names its author, then nobody once unset', async () => {
    expect(await findRunsAs()).toEqual({
      type: 'WORKSPACE_MEMBER',
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      name: 'Jane Austen',
      isAvailable: true,
    });

    await setRunAs(null);

    expect(await findRunsAs()).toBeNull();
  });

  it('says when the workflow holds no role anymore', async () => {
    await setRunAs({
      authority: { type: 'workflow', workflowId: coreWorkflowId },
      limits: [],
    });

    expect(await findRunsAs()).toEqual({
      type: 'ROLE',
      workspaceMemberId: null,
      name: null,
      isAvailable: false,
    });
  });

  it('names who a run acts as, whatever its workflow says now', async () => {
    const [{ id: workflowRunId }] = await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."workflowRun" (name, "coreWorkflowId", status, state)
       VALUES ('Run', $1, 'COMPLETED', $2) RETURNING id`,
      [coreWorkflowId, JSON.stringify({ identity: JONY_IDENTITY })],
    );

    expect(
      await queryAsJane({
        query: `query ($workflowRunId: UUID!) {
          coreWorkflowRunIdentity(workflowRunId: $workflowRunId) { type name isAvailable }
        }`,
        variables: { workflowRunId },
      }),
    ).toEqual({
      coreWorkflowRunIdentity: {
        type: 'WORKSPACE_MEMBER',
        name: 'Jony Ive',
        isAvailable: true,
      },
    });
  });
});
