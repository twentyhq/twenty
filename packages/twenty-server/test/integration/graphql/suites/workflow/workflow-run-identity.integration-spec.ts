import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { generateMemberAccessToken } from 'test/integration/graphql/suites/workflow/utils/generate-member-access-token.util';
import { runWorkflowThroughMcp } from 'test/integration/graphql/suites/workflow/utils/run-workflow-through-mcp.util';
import {
  waitForWorkflowCompletion,
  waitForWorkflowRunStepStatus,
} from 'test/integration/graphql/suites/workflow/utils/workflow-run-test.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  DEFAULT_APP_ACCESS_TOKEN_NAME,
  DEFAULT_APP_APPLICATION_ACCESS_TOKEN_NAME,
} from 'twenty-shared/application-runtime';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { type RoleTargetService } from 'src/engine/metadata-modules/role-target/services/role-target.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

describe('identity of a workflow run (integration)', () => {
  const coreWorkflowIds: string[] = [];
  const companyNames: string[] = [];
  let readOnlyRoleId: string;
  let agentId: string;
  let originalMemberRoleId: string;

  const createCompanyWorkflow = async ({
    trigger,
    delayInSeconds,
  }: {
    trigger: { type: string; settings: object };
    delayInSeconds?: number;
  }) => {
    const companyName = `Run identity ${randomUUID()}`;
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: companyName,
    });

    coreWorkflowIds.push(coreWorkflowId);
    companyNames.push(companyName);

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Trigger',
        nextStepIds: [],
        position: { x: 0, y: 0 },
        ...trigger,
      },
    });

    let parentStepId = 'trigger';

    if (isDefined(delayInSeconds)) {
      const delayStep = await createCoreWorkflowVersionStep({
        coreWorkflowVersionId,
        stepType: 'DELAY',
      });

      await updateCoreWorkflowVersionStep({
        coreWorkflowVersionId,
        step: {
          ...delayStep,
          settings: {
            ...delayStep.settings,
            input: {
              delayType: 'DURATION',
              duration: { seconds: delayInSeconds },
            },
          },
        },
      });
      parentStepId = delayStep.id;
    }

    const createStep = await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CREATE_RECORD',
      parentStepId,
    });

    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: {
        ...createStep,
        settings: {
          ...createStep.settings,
          input: {
            objectName: 'company',
            objectRecord: { name: companyName },
          },
        },
      },
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    return { coreWorkflowId, coreWorkflowVersionId, companyName, parentStepId };
  };

  const createCodeWorkflow = async ({ tokenName }: { tokenName: string }) => {
    const companyName = `Run identity ${randomUUID()}`;
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: companyName,
    });

    coreWorkflowIds.push(coreWorkflowId);
    companyNames.push(companyName);

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Trigger',
        type: 'MANUAL',
        settings: { outputSchema: {} },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
    });

    const codeStep = await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CODE',
      parentStepId: 'trigger',
    });

    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: {
        ...codeStep,
        settings: {
          ...codeStep.settings,
          input: {
            code: `export const main = async () => {
              const response = await fetch('http://localhost:${APP_PORT}/graphql', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: 'Bearer ' + process.env.${tokenName},
                },
                body: JSON.stringify({
                  query: 'mutation { createCompany(data: { name: "${companyName}" }) { id } }',
                }),
              });

              return response.json();
            };`,
            logicFunctionInput: {},
          },
        },
      },
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    return { coreWorkflowVersionId, companyName };
  };

  const countCompanies = async (companyName: string): Promise<number> => {
    const [{ count }] = await global.testDataSource.query(
      `SELECT COUNT(*)::int AS count FROM "${SCHEMA}"."company" WHERE name = $1`,
      [companyName],
    );

    return count;
  };

  const setWorkflowCreator = async ({
    coreWorkflowId,
    userWorkspaceId,
  }: {
    coreWorkflowId: string;
    userWorkspaceId: string | null;
  }) => {
    await global.testDataSource.query(
      `UPDATE core."workflow" SET "createdByUserWorkspaceId" = $2 WHERE id = $1`,
      [coreWorkflowId, userWorkspaceId],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);
  };

  beforeAll(async () => {
    originalMemberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Run identity read only',
        canUpdateAllSettings: false,
        canAccessAllApplications: true,
        canAccessAllTools: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: true,
        canBeAssignedToAgents: true,
        canBeAssignedToApiKeys: false,
      },
    });

    readOnlyRoleId = roleData.createOneRole.id;

    await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: readOnlyRoleId,
        permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
      },
    });

    const { data: agentData } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Run identity agent',
        prompt: 'Run workflows',
        modelId: TEST_AI_MODEL_ID,
        roleId: readOnlyRoleId,
      },
    });

    agentId = agentData.createOneAgent.id;
  });

  afterAll(async () => {
    await updateWorkspaceMemberRole({
      expectToFail: false,
      input: {
        roleId: originalMemberRoleId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      },
    });
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."workflowRun" WHERE "coreWorkflowId" = ANY($1)`,
      [coreWorkflowIds],
    );
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."company" WHERE name = ANY($1)`,
      [companyNames],
    );
    await deleteCoreWorkflows({ coreWorkflowIds });
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: readOnlyRoleId },
    });
  });

  it.each([
    {
      name: 'lets a run its member started directly write what the member can',
      isStartedThroughAgent: false,
      expectedStatus: 'COMPLETED',
      expectedCompanyCount: 1,
    },
    {
      name: 'keeps the run within the agent the member started it through',
      isStartedThroughAgent: true,
      expectedStatus: 'FAILED',
      expectedCompanyCount: 0,
    },
  ])(
    '$name',
    async ({ isStartedThroughAgent, expectedStatus, expectedCompanyCount }) => {
      const { coreWorkflowVersionId, companyName } =
        await createCompanyWorkflow({
          trigger: { type: 'MANUAL', settings: { outputSchema: {} } },
        });
      const output = await runWorkflowThroughMcp({
        coreWorkflowVersionId,
        token: await generateMemberAccessToken({
          userId: USER_DATA_SEED_IDS.JANE,
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
          ...(isStartedThroughAgent ? { agentId } : {}),
        }),
      });

      expect(output.success).toBe(true);

      const workflowRun = await waitForWorkflowCompletion(
        output.result!.workflowRunId,
      );

      expect(workflowRun?.status).toBe(expectedStatus);
      expect(await countCompanies(companyName)).toBe(expectedCompanyCount);
    },
  );

  it.each([
    { tokenName: DEFAULT_APP_ACCESS_TOKEN_NAME, isStartedThroughAgent: false },
    { tokenName: DEFAULT_APP_ACCESS_TOKEN_NAME, isStartedThroughAgent: true },
    {
      tokenName: DEFAULT_APP_APPLICATION_ACCESS_TOKEN_NAME,
      isStartedThroughAgent: false,
    },
    {
      tokenName: DEFAULT_APP_APPLICATION_ACCESS_TOKEN_NAME,
      isStartedThroughAgent: true,
    },
  ])(
    'holds the API calls of a code step to the limits of the run ($tokenName, through an agent: $isStartedThroughAgent)',
    async ({ tokenName, isStartedThroughAgent }) => {
      const { coreWorkflowVersionId, companyName } = await createCodeWorkflow({
        tokenName,
      });
      const output = await runWorkflowThroughMcp({
        coreWorkflowVersionId,
        token: await generateMemberAccessToken({
          userId: USER_DATA_SEED_IDS.JANE,
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
          ...(isStartedThroughAgent ? { agentId } : {}),
        }),
      });
      const workflowRun = await waitForWorkflowCompletion(
        output.result!.workflowRunId,
      );

      expect(workflowRun?.status).toBe('COMPLETED');
      expect(await countCompanies(companyName)).toBe(
        isStartedThroughAgent ? 0 : 1,
      );
    },
  );

  it('keeps acting as the creator it started with when the workflow loses its creator', async () => {
    await updateWorkspaceMemberRole({
      expectToFail: false,
      input: {
        roleId: readOnlyRoleId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      },
    });

    const { coreWorkflowId, companyName } = await createCompanyWorkflow({
      trigger: {
        type: 'WEBHOOK',
        settings: {
          outputSchema: {},
          httpMethod: 'GET',
          authentication: null,
        },
      },
      delayInSeconds: 5,
    });

    await setWorkflowCreator({
      coreWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    const webhookResponse = await request(`http://localhost:${APP_PORT}`).get(
      `/webhooks/workflows/${SEED_APPLE_WORKSPACE_ID}/${coreWorkflowId}`,
    );

    expect(webhookResponse.body.success).toBe(true);

    await setWorkflowCreator({ coreWorkflowId, userWorkspaceId: null });

    const workflowRun = await waitForWorkflowCompletion(
      webhookResponse.body.workflowRunId,
    );

    expect(workflowRun?.status).toBe('FAILED');
    expect(await countCompanies(companyName)).toBe(0);
  });

  it('runs with the role of the workflow, and with the default role once that role is deleted', async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Run identity workflow role',
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: true,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: false,
      },
    });
    const workflowRoleId = roleData.createOneRole.id;
    const {
      coreWorkflowId,
      companyName,
      parentStepId: delayStepId,
    } = await createCompanyWorkflow({
      trigger: {
        type: 'WEBHOOK',
        settings: {
          outputSchema: {},
          httpMethod: 'GET',
          authentication: null,
        },
      },
      delayInSeconds: 5,
    });

    await getAppProviderByClassName<RoleTargetService>(
      'RoleTargetService',
    ).create({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      createRoleTargetInput: {
        roleId: workflowRoleId,
        targetId: coreWorkflowId,
        targetMetadataForeignKey: 'workflowId',
      },
    });

    const runAsWorkflow = async () => {
      const { body } = await request(`http://localhost:${APP_PORT}`).get(
        `/webhooks/workflows/${SEED_APPLE_WORKSPACE_ID}/${coreWorkflowId}`,
      );

      // Starting a run rewrites its whole state, which would drop an identity set before the delay
      await waitForWorkflowRunStepStatus(
        body.workflowRunId,
        delayStepId,
        'PENDING',
      );
      await global.testDataSource.query(
        `UPDATE "${SCHEMA}"."workflowRun"
         SET state = jsonb_set(state, '{identity}', $2::jsonb)
         WHERE id = $1`,
        [
          body.workflowRunId,
          JSON.stringify({
            authority: { type: 'workflow', workflowId: coreWorkflowId },
            limits: [],
          }),
        ],
      );

      return waitForWorkflowCompletion(body.workflowRunId);
    };

    expect((await runAsWorkflow())?.status).toBe('FAILED');
    expect(await countCompanies(companyName)).toBe(0);

    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: workflowRoleId },
    });

    expect((await runAsWorkflow())?.status).toBe('COMPLETED');
    expect(await countCompanies(companyName)).toBe(1);

    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });

    const { flatRoleTargetMaps } =
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['flatRoleTargetMaps']);

    expect(
      findFlatRoleTargetFromForeignKey({
        flatRoleTargetMaps,
        targetMetadataForeignKey: 'workflowId',
        targetId: coreWorkflowId,
      }),
    ).toBeUndefined();
  });
});
