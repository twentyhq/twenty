import request from 'supertest';
import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const REMOVED_WORKSPACE_MEMBER_ID = '20202020-0000-4000-8000-000000000404';

const query = async ({
  token,
  document,
  variables,
}: {
  token: string;
  document: string;
  variables?: object;
}) => {
  const { body } = await request(`http://localhost:${APP_PORT}`)
    .post('/graphql')
    .set('Authorization', `Bearer ${token}`)
    .send({ query: document, variables });

  return body;
};

const findRunningAs = ({
  workspaceMemberId,
  token,
}: {
  workspaceMemberId: string;
  token: string;
}) =>
  query({
    token,
    document: `query ($workspaceMemberId: UUID!) {
      coreWorkflowsRunningAs(workspaceMemberId: $workspaceMemberId) { workflows { id } hiddenCount }
    }`,
    variables: { workspaceMemberId },
  });

const findIdsWithoutIdentity = async () => {
  const { data } = await query({
    token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    document: `query { coreWorkflowsWithoutRunIdentity { workflows { id } } }`,
  });

  return data.coreWorkflowsWithoutRunIdentity.workflows.map(
    ({ id }: { id: string }) => id,
  );
};

const runAsMe = ({
  coreWorkflowIds,
  token,
}: {
  coreWorkflowIds: string[];
  token: string;
}) =>
  query({
    token,
    document: `mutation ($input: RunCoreWorkflowsAsMeInput!) { runCoreWorkflowsAsMe(input: $input) }`,
    variables: { input: { coreWorkflowIds } },
  });

describe('Handing over the workflows a member runs (e2e)', () => {
  let coreWorkflowId: string;
  let manualCoreWorkflowId: string;

  const createActiveWorkflow = async (trigger: object) => {
    const created = await createCoreWorkflow({ name: 'Handover' });

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId: created.coreWorkflowVersionId,
      trigger: {
        name: 'Trigger',
        nextStepIds: [],
        position: { x: 0, y: 0 },
        ...trigger,
      },
    });
    await createCoreWorkflowVersionStep({
      coreWorkflowVersionId: created.coreWorkflowVersionId,
      stepType: 'DELAY',
    });
    await activateCoreWorkflowVersion({
      coreWorkflowVersionId: created.coreWorkflowVersionId,
    });

    return created.coreWorkflowId;
  };

  const setRunningAs = async (workspaceMemberId: string) => {
    await global.testDataSource.query(
      `UPDATE core."workflow" SET "runAs" = $2::jsonb WHERE id = ANY($1)`,
      [
        [coreWorkflowId, manualCoreWorkflowId],
        JSON.stringify({
          authority: { type: 'workspaceMember', workspaceMemberId },
          limits: [],
        }),
      ],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);
  };

  beforeAll(async () => {
    coreWorkflowId = await createActiveWorkflow({
      type: 'DATABASE_EVENT',
      settings: { eventName: 'rocket.created', outputSchema: {} },
    });
    manualCoreWorkflowId = await createActiveWorkflow({
      type: 'MANUAL',
      settings: { outputSchema: {} },
    });
  });

  afterAll(() =>
    deleteCoreWorkflows({
      coreWorkflowIds: [coreWorkflowId, manualCoreWorkflowId].filter(Boolean),
    }),
  );

  it('lists only the automatic workflows a member runs', async () => {
    await setRunningAs(WORKSPACE_MEMBER_DATA_SEED_IDS.JONY);

    const { data } = await findRunningAs({
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(data.coreWorkflowsRunningAs).toEqual({
      workflows: [{ id: coreWorkflowId }],
      hiddenCount: 0,
    });
  });

  it('refuses the list and the handover to a member without the permissions', async () => {
    const { errors: listErrors } = await findRunningAs({
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    const { errors: handoverErrors } = await runAsMe({
      coreWorkflowIds: [coreWorkflowId],
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(listErrors).toHaveLength(1);
    expect(handoverErrors).toHaveLength(1);
  });

  it('lists a workflow whose member is gone until someone takes it over', async () => {
    await setRunningAs(REMOVED_WORKSPACE_MEMBER_ID);

    const idsWithoutIdentity = await findIdsWithoutIdentity();

    expect(idsWithoutIdentity).toContain(coreWorkflowId);
    expect(idsWithoutIdentity).not.toContain(manualCoreWorkflowId);

    expect(
      await runAsMe({
        coreWorkflowIds: [coreWorkflowId],
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    ).toEqual({ data: { runCoreWorkflowsAsMe: true } });

    expect(await findIdsWithoutIdentity()).not.toContain(coreWorkflowId);
    expect(
      await global.testDataSource.query(
        `SELECT "runAs" FROM core."workflow" WHERE id = $1`,
        [coreWorkflowId],
      ),
    ).toEqual([
      {
        runAs: {
          authority: {
            type: 'workspaceMember',
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          },
          limits: [],
        },
      },
    ]);
  });
});
