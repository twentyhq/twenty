import { randomUUID } from 'node:crypto';

import { buildAiRunToolContext } from 'test/integration/ai/utils/build-ai-run-tool-context.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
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

const TOOL_NAMES_CLOSED_TO_AGENTS = [
  'create_agent',
  'create_trigger',
  'delete_role',
  'delete_trigger',
  'install_application',
  'revoke_workspace_invitation',
  'save_role',
  'uninstall_application',
  'update_application_variable',
];

const getToolRegistryService = () =>
  getAppProviderByClassName<ToolRegistryService>('ToolRegistryService');

describe('tools of an agent run by an API key', () => {
  let roleId: string;
  let agentId: string;

  const findToolNames = async ({
    authority,
    agentIdOfRun = agentId,
  }: {
    authority: RunAuthority;
    agentIdOfRun?: string;
  }) => {
    const catalog = await getToolRegistryService().getCatalog(
      await buildAiRunToolContext({ authority, agentId: agentIdOfRun }),
    );

    return catalog.map(({ name }) => name);
  };

  beforeAll(async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: `Unrestricted agent ${randomUUID().slice(0, 8)}`,
        canUpdateAllSettings: true,
        canAccessAllTools: true,
        canAccessAllApplications: true,
        canBeAssignedToAgents: true,
      },
    });

    roleId = roleData.createOneRole.id;

    const { data: agentData } = await createOneAgent({
      expectToFail: false,
      input: {
        label: `Unrestricted agent ${randomUUID().slice(0, 8)}`,
        prompt: 'Maintain the workspace',
        modelId: TEST_AI_MODEL_ID,
        roleId,
      },
    });

    agentId = agentData.createOneAgent.id;
  });

  afterAll(async () => {
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: roleId },
    });
  });

  it('leave out the tools closed to agents, which the API key can still use directly', async () => {
    const catalogOfApiKey = await getMcpToolCatalog({
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(
      Object.values(catalogOfApiKey)
        .flat()
        .map(({ name }) => name),
    ).toEqual(expect.arrayContaining(TOOL_NAMES_CLOSED_TO_AGENTS));

    const toolNames = await findToolNames({ authority: API_KEY });

    expect(toolNames).toContain('update_trigger');
    expect(
      toolNames.filter((name) => TOOL_NAMES_CLOSED_TO_AGENTS.includes(name)),
    ).toEqual([]);
  });

  it('are all available when a member runs the same agent', async () => {
    const [toolNamesOfApiKeyRun, toolNamesOfMemberRun] = await Promise.all([
      findToolNames({ authority: API_KEY }),
      findToolNames({ authority: MEMBER }),
    ]);

    expect(
      toolNamesOfApiKeyRun.filter(
        (name) => !toolNamesOfMemberRun.includes(name),
      ),
    ).toEqual([]);
  });

  it('refuse a call to a tool closed to agents, with or without a stored agent', async () => {
    for (const agentIdOfRun of [agentId, undefined]) {
      expect(
        await getToolRegistryService().resolveAndExecute(
          'delete_trigger',
          { id: randomUUID() },
          await buildAiRunToolContext({
            authority: API_KEY,
            agentId: agentIdOfRun,
          }),
        ),
      ).toMatchObject({
        success: false,
        message: 'Tool "delete_trigger" not found',
      });
    }
  });

  it('list the inbox channels', async () => {
    expect(
      await getToolRegistryService().resolveAndExecute(
        'list_inbox_channels',
        {},
        await buildAiRunToolContext({ authority: API_KEY, agentId }),
      ),
    ).toMatchObject({
      success: true,
      result: {
        channels: expect.arrayContaining([
          expect.objectContaining({ name: 'General' }),
        ]),
      },
    });
  });
});
