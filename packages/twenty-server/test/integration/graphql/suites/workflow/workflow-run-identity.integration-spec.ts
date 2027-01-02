import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deactivateCoreWorkflowVersion,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { generateMemberAccessToken } from 'test/integration/graphql/suites/workflow/utils/generate-member-access-token.util';
import { runWorkflowThroughMcp } from 'test/integration/graphql/suites/workflow/utils/run-workflow-through-mcp.util';
import { waitForWorkflowCompletion } from 'test/integration/graphql/suites/workflow/utils/workflow-run-test.util';
import { createApiKey } from 'test/integration/graphql/utils/create-api-key.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { revokeApiKey } from 'test/integration/graphql/utils/revoke-api-key.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { findApplicationIdByUniversalIdentifier } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import {
  connectOAuthClient,
  registerOAuthClient,
} from 'test/integration/oauth/utils/connect-oauth-client.util';
import { saveOAuthClientRecordsPermissions } from 'test/integration/oauth/utils/save-oauth-client-records-permissions.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { buildRecordsPermissions } from 'twenty-shared/application';
import {
  DEFAULT_APP_ACCESS_TOKEN_NAME,
  DEFAULT_APP_APPLICATION_ACCESS_TOKEN_NAME,
} from 'twenty-shared/application-runtime';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { type RoleTargetService } from 'src/engine/metadata-modules/role-target/services/role-target.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WEBHOOK_TRIGGER = {
  type: 'WEBHOOK',
  settings: { outputSchema: {}, httpMethod: 'GET', authentication: null },
};

const MANUAL_TRIGGER = { type: 'MANUAL', settings: { outputSchema: {} } };

const FULL_ACCESS = buildRecordsPermissions(() => true);
const READ_ONLY = buildRecordsPermissions(
  (action) => action === 'canReadAllRecords',
);

// A refused code step still succeeds, as only the API calls of its code are refused
const AUTOMATIC_WORKFLOW_STEPS = [
  { name: 'record step', tokenName: undefined, statusWhenRefused: 'FAILED' },
  {
    name: 'code step calling as the member',
    tokenName: DEFAULT_APP_ACCESS_TOKEN_NAME,
    statusWhenRefused: 'COMPLETED',
  },
  {
    name: 'code step calling as the application',
    tokenName: DEFAULT_APP_APPLICATION_ACCESS_TOKEN_NAME,
    statusWhenRefused: 'COMPLETED',
  },
];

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
    token,
  }: {
    trigger: { type: string; settings: object };
    delayInSeconds?: number;
    token?: string;
  }) => {
    const companyName = `Run identity ${randomUUID()}`;
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: companyName,
      token,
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
      token,
    });

    let parentStepId = 'trigger';

    if (isDefined(delayInSeconds)) {
      const delayStep = await createCoreWorkflowVersionStep({
        coreWorkflowVersionId,
        stepType: 'DELAY',
        token,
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
        token,
      });
      parentStepId = delayStep.id;
    }

    const createStep = await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CREATE_RECORD',
      parentStepId,
      token,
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
      token,
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId, token });

    return { coreWorkflowId, coreWorkflowVersionId, companyName };
  };

  const createCodeWorkflow = async ({
    tokenName,
    trigger,
    token,
  }: {
    tokenName: string;
    trigger: { type: string; settings: object };
    token?: string;
  }) => {
    const companyName = `Run identity ${randomUUID()}`;
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: companyName,
      token,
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
      token,
    });

    const codeStep = await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CODE',
      parentStepId: 'trigger',
      token,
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
      token,
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId, token });

    return { coreWorkflowId, coreWorkflowVersionId, companyName };
  };

  const countCompanies = async (companyName: string): Promise<number> => {
    const [{ count }] = await global.testDataSource.query(
      `SELECT COUNT(*)::int AS count FROM "${SCHEMA}"."company" WHERE name = $1`,
      [companyName],
    );

    return count;
  };

  const setWorkflowRunAs = async ({
    coreWorkflowId,
    runAs,
  }: {
    coreWorkflowId: string;
    runAs: RunIdentity | null;
  }) => {
    await global.testDataSource.query(
      `UPDATE core."workflow" SET "runAs" = $2::jsonb WHERE id = $1`,
      [coreWorkflowId, isDefined(runAs) ? JSON.stringify(runAs) : null],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);
  };

  const runThroughWebhook = async (coreWorkflowId: string) => {
    const { body } = await request(`http://localhost:${APP_PORT}`).get(
      `/webhooks/workflows/${SEED_APPLE_WORKSPACE_ID}/${coreWorkflowId}`,
    );

    expect(body.success).toBe(true);

    return waitForWorkflowCompletion(body.workflowRunId);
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
          trigger: MANUAL_TRIGGER,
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
        trigger: MANUAL_TRIGGER,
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

  it('acts as the member its workflow runs as when it starts, whatever the workflow says next', async () => {
    await updateWorkspaceMemberRole({
      expectToFail: false,
      input: {
        roleId: readOnlyRoleId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      },
    });

    const { coreWorkflowId, companyName } = await createCompanyWorkflow({
      trigger: WEBHOOK_TRIGGER,
      delayInSeconds: 5,
    });

    await setWorkflowRunAs({
      coreWorkflowId,
      runAs: {
        authority: {
          type: 'workspaceMember',
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
        limits: [],
      },
    });

    const run = runThroughWebhook(coreWorkflowId);

    await new Promise((resolve) => setTimeout(resolve, 2000));
    await setWorkflowRunAs({
      coreWorkflowId,
      runAs: {
        authority: {
          type: 'workspaceMember',
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        },
        limits: [],
      },
    });

    expect((await run)?.status).toBe('FAILED');
    expect(await countCompanies(companyName)).toBe(0);
  });

  it('refuses an automatic run when the workflow does not say who it runs as', async () => {
    const { coreWorkflowId, companyName } = await createCompanyWorkflow({
      trigger: WEBHOOK_TRIGGER,
    });

    await setWorkflowRunAs({ coreWorkflowId, runAs: null });

    expect((await runThroughWebhook(coreWorkflowId))?.status).toBe('FAILED');
    expect(await countCompanies(companyName)).toBe(0);
  });

  it('stops the tokens of a run once the API key it acts as is revoked', async () => {
    const { body } = await createApiKey({
      name: 'Run identity key',
      expiresAt: '2999-01-01T00:00:00.000Z',
      roleId: (await findOneRoleByLabel({ label: 'Admin' })).id,
      accessToken: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
    const apiKeyId = body.data.createApiKey.id;
    const { coreWorkflowId, companyName } = await createCodeWorkflow({
      tokenName: DEFAULT_APP_ACCESS_TOKEN_NAME,
      trigger: WEBHOOK_TRIGGER,
    });

    await setWorkflowRunAs({
      coreWorkflowId,
      runAs: { authority: { type: 'apiKey', apiKeyId }, limits: [] },
    });

    const generateTokenSpy = jest.spyOn(
      getAppProviderByClassName<ApplicationTokenService>(
        'ApplicationTokenService',
      ),
      'generateApplicationAccessToken',
    );

    try {
      await runThroughWebhook(coreWorkflowId);

      expect(await countCompanies(companyName)).toBe(1);

      const { token } = await generateTokenSpy.mock.results[0].value;
      const createCompany = () =>
        createOneOperation({
          objectMetadataSingularName: 'company',
          input: { name: companyName },
          token,
        });

      expect((await createCompany()).errors).toBeUndefined();

      await revokeApiKey({
        apiKeyId,
        accessToken: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect((await createCompany()).errors).toBeDefined();
      expect(await countCompanies(companyName)).toBe(2);
    } finally {
      generateTokenSpy.mockRestore();
      await global.testDataSource.query(
        `DELETE FROM core."apiKey" WHERE id = $1`,
        [apiKeyId],
      );
    }
  });

  it('runs with the role of the workflow, and with the default role once that role is deleted', async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Run identity workflow role',
        canUpdateAllSettings: false,
        canAccessAllApplications: true,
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
    const { coreWorkflowId, companyName } = await createCompanyWorkflow({
      trigger: WEBHOOK_TRIGGER,
    });
    const codeWorkflow = await createCodeWorkflow({
      tokenName: DEFAULT_APP_ACCESS_TOKEN_NAME,
      trigger: WEBHOOK_TRIGGER,
    });

    for (const workflowId of [coreWorkflowId, codeWorkflow.coreWorkflowId]) {
      await getAppProviderByClassName<RoleTargetService>(
        'RoleTargetService',
      ).create({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        createRoleTargetInput: {
          roleId: workflowRoleId,
          targetId: workflowId,
          targetMetadataForeignKey: 'workflowId',
        },
      });
      await setWorkflowRunAs({
        coreWorkflowId: workflowId,
        runAs: { authority: { type: 'workflow', workflowId }, limits: [] },
      });
    }

    expect((await runThroughWebhook(coreWorkflowId))?.status).toBe('FAILED');
    expect(await countCompanies(companyName)).toBe(0);

    // The step itself succeeds, but the API refuses its token
    expect((await runThroughWebhook(codeWorkflow.coreWorkflowId))?.status).toBe(
      'COMPLETED',
    );
    expect(await countCompanies(codeWorkflow.companyName)).toBe(0);

    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: workflowRoleId },
    });

    expect((await runThroughWebhook(coreWorkflowId))?.status).toBe('COMPLETED');
    expect(await countCompanies(companyName)).toBe(1);
    await runThroughWebhook(codeWorkflow.coreWorkflowId);
    expect(await countCompanies(codeWorkflow.companyName)).toBe(1);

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

  describe('when an OAuth client creates the workflow', () => {
    let clientId: string;
    let clientToken: string;
    let applicationUniversalIdentifier: string;
    let applicationId: string;

    const createAutomaticWorkflow = ({
      step,
      token,
    }: {
      step: (typeof AUTOMATIC_WORKFLOW_STEPS)[number];
      token?: string;
    }) =>
      isDefined(step.tokenName)
        ? createCodeWorkflow({
            tokenName: step.tokenName,
            trigger: WEBHOOK_TRIGGER,
            token,
          })
        : createCompanyWorkflow({ trigger: WEBHOOK_TRIGGER, token });

    beforeAll(async () => {
      await clearOAuthRateLimits();
      ({ clientId, applicationUniversalIdentifier } = await registerOAuthClient(
        'Run identity client',
      ));
      clientToken = await connectOAuthClient({
        clientId,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
      applicationId = (await findApplicationIdByUniversalIdentifier({
        universalIdentifier: applicationUniversalIdentifier,
      }))!;
    });

    afterAll(async () => {
      await global.testDataSource.query(
        `DELETE FROM core."appToken" WHERE context->>'clientId' = $1`,
        [clientId],
      );
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    });

    it.each(AUTOMATIC_WORKFLOW_STEPS)(
      'holds its automatic runs to the limit of the client until an admin lifts it ($name)',
      async (step) => {
        await saveOAuthClientRecordsPermissions({
          applicationId,
          recordsPermissions: READ_ONLY,
        });

        const { coreWorkflowId, companyName } = await createAutomaticWorkflow({
          step,
          token: clientToken,
        });

        expect((await runThroughWebhook(coreWorkflowId))?.status).toBe(
          step.statusWhenRefused,
        );
        expect(await countCompanies(companyName)).toBe(0);

        await saveOAuthClientRecordsPermissions({
          applicationId,
          recordsPermissions: FULL_ACCESS,
        });

        expect((await runThroughWebhook(coreWorkflowId))?.status).toBe(
          'COMPLETED',
        );
        expect(await countCompanies(companyName)).toBe(1);
      },
    );

    it.each(AUTOMATIC_WORKFLOW_STEPS)(
      'takes nothing away while the client has full access ($name)',
      async (step) => {
        await saveOAuthClientRecordsPermissions({
          applicationId,
          recordsPermissions: FULL_ACCESS,
        });

        const { coreWorkflowId, companyName } = await createAutomaticWorkflow({
          step,
          token: clientToken,
        });

        expect((await runThroughWebhook(coreWorkflowId))?.status).toBe(
          'COMPLETED',
        );
        expect(await countCompanies(companyName)).toBe(1);
      },
    );

    it.each(AUTOMATIC_WORKFLOW_STEPS)(
      'does not limit a workflow the member creates directly ($name)',
      async (step) => {
        await saveOAuthClientRecordsPermissions({
          applicationId,
          recordsPermissions: READ_ONLY,
        });

        const { coreWorkflowId, companyName } = await createAutomaticWorkflow({
          step,
        });

        expect((await runThroughWebhook(coreWorkflowId))?.status).toBe(
          'COMPLETED',
        );
        expect(await countCompanies(companyName)).toBe(1);
      },
    );

    it('holds a workflow of the member it publishes with full access to a later limit', async () => {
      await saveOAuthClientRecordsPermissions({
        applicationId,
        recordsPermissions: FULL_ACCESS,
      });

      const { coreWorkflowId, coreWorkflowVersionId, companyName } =
        await createCompanyWorkflow({ trigger: WEBHOOK_TRIGGER });

      await deactivateCoreWorkflowVersion({ coreWorkflowVersionId });
      await activateCoreWorkflowVersion({
        coreWorkflowVersionId,
        token: clientToken,
      });

      expect((await runThroughWebhook(coreWorkflowId))?.status).toBe(
        'COMPLETED',
      );
      expect(await countCompanies(companyName)).toBe(1);

      await saveOAuthClientRecordsPermissions({
        applicationId,
        recordsPermissions: READ_ONLY,
      });

      expect((await runThroughWebhook(coreWorkflowId))?.status).toBe('FAILED');
      expect(await countCompanies(companyName)).toBe(1);
    });

    it('refuses its automatic runs once the client is uninstalled', async () => {
      await saveOAuthClientRecordsPermissions({
        applicationId,
        recordsPermissions: FULL_ACCESS,
      });

      const { coreWorkflowId, companyName } = await createCompanyWorkflow({
        trigger: WEBHOOK_TRIGGER,
        token: clientToken,
      });

      await uninstallApplication({
        universalIdentifier: applicationUniversalIdentifier,
        expectToFail: false,
      });

      expect((await runThroughWebhook(coreWorkflowId))?.status).toBe('FAILED');
      expect(await countCompanies(companyName)).toBe(0);
    });
  });
});
