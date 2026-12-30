import { randomUUID } from 'node:crypto';

import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { createTrigger } from 'test/integration/metadata/suites/trigger/utils/create-trigger.util';
import { findTriggers } from 'test/integration/metadata/suites/trigger/utils/find-triggers.util';
import { updateTrigger } from 'test/integration/metadata/suites/trigger/utils/update-trigger.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';
import { HTTPMethod } from 'twenty-shared/types';

import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type AgentRunCallerContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-context.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { API_KEY_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/api-key-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const API_KEY: RunAuthority = {
  type: 'apiKey',
  apiKeyId: API_KEY_DATA_SEED_IDS.ID_1,
};
const MEMBER: RunAuthority = {
  type: 'workspaceMember',
  workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
};

const REFUSAL = {
  success: false,
  error: expect.stringContaining('Only a person or an API key can change'),
};

const buildRouteSettings = (isAuthRequired: boolean) => ({
  path: `/route-authentication/${randomUUID()}`,
  httpMethods: [HTTPMethod.POST],
  isAuthRequired,
});

type AiRun = { authority: RunAuthority; hasStoredAgent: boolean };

describe('authentication of a route trigger', () => {
  let agentRoleId: string;
  let agentId: string;
  let logicFunctionId: string;

  const executeToolInAiRun = async ({
    run: { authority, hasStoredAgent },
    toolName,
    input,
  }: {
    run: AiRun;
    toolName: string;
    input: Record<string, unknown>;
  }): Promise<ToolOutput> => {
    const [{ workspace }, { workspaceCustomFlatApplication: application }] =
      await Promise.all([
        resolveWorkspaceMemberAuthContext({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        }),
        getAppProviderByClassName<ApplicationService>(
          'ApplicationService',
        ).findWorkspaceTwentyStandardAndCustomApplicationOrThrow({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        }),
      ]);
    const { authContext } =
      await getAppProviderByClassName<AgentRunCallerContextService>(
        'AgentRunCallerContextService',
      ).buildExecutionContext({
        workspace,
        identity: { authority, limits: [] },
        requestUserWorkspaceId: null,
        agentId: hasStoredAgent ? agentId : undefined,
        application,
        callerApplication: undefined,
      });

    return getAppProviderByClassName<ToolRegistryService>(
      'ToolRegistryService',
    ).resolveAndExecute(toolName, input, {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      authContext,
      application,
    });
  };

  const createRoute = async (isAuthRequired: boolean) => {
    const settings = buildRouteSettings(isAuthRequired);
    const { data } = await createTrigger({
      expectToFail: false,
      input: { logicFunctionId, type: 'ROUTE', settings },
    });

    return { id: data.createTrigger.id, settings };
  };

  const expectOnlyRoute = async (settings: Record<string, unknown>) => {
    const { data } = await findTriggers({
      expectToFail: false,
      input: { logicFunctionId },
    });

    expect(data.triggers).toEqual([
      expect.objectContaining({ settings: expect.objectContaining(settings) }),
    ]);
  };

  beforeAll(async () => {
    const { data } = await createOneRole({
      expectToFail: false,
      input: {
        label: `Function maintainer ${randomUUID().slice(0, 8)}`,
        canUpdateAllSettings: true,
        canAccessAllTools: true,
        canAccessAllApplications: true,
        canBeAssignedToAgents: true,
      },
    });

    agentRoleId = data.createOneRole.id;
  });

  afterAll(async () => {
    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: agentRoleId },
    });
  });

  beforeEach(async () => {
    const [{ data: agentData }, { data: logicFunctionData }] =
      await Promise.all([
        createOneAgent({
          expectToFail: false,
          input: {
            label: `Route agent ${randomUUID().slice(0, 8)}`,
            prompt: 'Maintain the functions',
            modelId: TEST_AI_MODEL_ID,
            roleId: agentRoleId,
          },
        }),
        createOneLogicFunction({
          expectToFail: false,
          input: { name: `route-authentication-${randomUUID().slice(0, 8)}` },
        }),
      ]);

    agentId = agentData.createOneAgent.id;
    logicFunctionId = logicFunctionData.createOneLogicFunction.id;
  });

  afterEach(async () => {
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    await deleteLogicFunction({
      expectToFail: false,
      input: { id: logicFunctionId },
    });
  });

  it.each([
    ['a person', () => APPLE_JANE_ADMIN_ACCESS_TOKEN],
    ['an API key', () => API_KEY_ACCESS_TOKEN],
  ])('can be changed by %s', async (_, getToken) => {
    const { id, settings } = await createRoute(true);
    const publicSettings = { ...settings, isAuthRequired: false };

    await updateTrigger({
      expectToFail: false,
      token: getToken(),
      input: { id, update: { settings: publicSettings } },
    });

    await expectOnlyRoute(publicSettings);
  });

  describe.each<[string, AiRun]>([
    ['an agent run by a member', { authority: MEMBER, hasStoredAgent: true }],
    [
      'an agent run by an API key',
      { authority: API_KEY, hasStoredAgent: true },
    ],
    [
      'an agent running on its own',
      { authority: { type: 'application' }, hasStoredAgent: true },
    ],
    [
      'an AI run without a stored agent',
      { authority: API_KEY, hasStoredAgent: false },
    ],
  ])('for %s', (_, run) => {
    it.each([true, false])(
      'cannot be changed when isAuthRequired is %s',
      async (isAuthRequired) => {
        const { id, settings } = await createRoute(isAuthRequired);

        expect(
          await executeToolInAiRun({
            run,
            toolName: 'update_trigger',
            input: {
              id,
              definition: {
                type: 'ROUTE',
                ...settings,
                isAuthRequired: !isAuthRequired,
              },
            },
          }),
        ).toMatchObject(REFUSAL);

        await expectOnlyRoute(settings);
      },
    );

    it('leaves the rest of the route editable', async () => {
      const { id, settings } = await createRoute(false);
      const renamedSettings = { ...settings, path: `${settings.path}/renamed` };

      expect(
        await executeToolInAiRun({
          run,
          toolName: 'update_trigger',
          input: {
            id,
            isActive: false,
            definition: { type: 'ROUTE', ...renamedSettings },
          },
        }),
      ).toMatchObject({ success: true, result: { isActive: false } });

      await expectOnlyRoute(renamedSettings);
    });
  });

  it('is always required on a route created by an AI run', async () => {
    const run: AiRun = { authority: API_KEY, hasStoredAgent: true };
    const protectedSettings = buildRouteSettings(true);

    expect(
      await executeToolInAiRun({
        run,
        toolName: 'create_trigger',
        input: {
          logicFunctionId,
          definition: { type: 'ROUTE', ...buildRouteSettings(false) },
        },
      }),
    ).toMatchObject(REFUSAL);
    expect(
      await executeToolInAiRun({
        run,
        toolName: 'create_trigger',
        input: {
          logicFunctionId,
          definition: { type: 'ROUTE', ...protectedSettings },
        },
      }),
    ).toMatchObject({ success: true });

    await expectOnlyRoute(protectedSettings);
  });
});
