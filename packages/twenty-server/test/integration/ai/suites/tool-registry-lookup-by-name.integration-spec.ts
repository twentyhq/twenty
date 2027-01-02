import { randomUUID } from 'node:crypto';

import { buildAiRunToolContext } from 'test/integration/ai/utils/build-ai-run-tool-context.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { COMMON_PRELOAD_TOOLS } from 'src/engine/core-modules/tool-provider/constants/common-preload-tools.const';
import { type DatabaseToolProvider } from 'src/engine/core-modules/tool-provider/providers/database-tool.provider';
import { type LogicFunctionToolProvider } from 'src/engine/core-modules/tool-provider/providers/logic-function-tool.provider';
import { type McpToolProvider } from 'src/engine/core-modules/tool-provider/providers/mcp-tool.provider';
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

const getToolRegistryService = () =>
  getAppProviderByClassName<ToolRegistryService>('ToolRegistryService');

describe('looking tools up by name', () => {
  let readOnlyRoleId: string;
  let readOnlyAgentId: string;

  beforeAll(async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: `Read only agent ${randomUUID().slice(0, 8)}`,
        canReadAllObjectRecords: true,
        canUpdateAllSettings: false,
        canAccessAllTools: false,
        canBeAssignedToAgents: true,
      },
    });

    readOnlyRoleId = roleData.createOneRole.id;

    const { data: agentData } = await createOneAgent({
      expectToFail: false,
      input: {
        label: `Read only agent ${randomUUID().slice(0, 8)}`,
        prompt: 'Read the workspace',
        modelId: TEST_AI_MODEL_ID,
        roleId: readOnlyRoleId,
      },
    });

    readOnlyAgentId = agentData.createOneAgent.id;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await deleteOneAgent({
      expectToFail: false,
      input: { id: readOnlyAgentId },
    });
    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: readOnlyRoleId },
    });
  });

  it.each([
    { caller: 'a member', authority: MEMBER, isReadOnly: false },
    { caller: 'an API key', authority: API_KEY, isReadOnly: false },
    { caller: 'a read only agent', authority: MEMBER, isReadOnly: true },
  ])(
    'returns what the catalog of $caller lists, tool by tool',
    async ({ authority, isReadOnly }) => {
      const context = await buildAiRunToolContext({
        authority,
        agentId: isReadOnly ? readOnlyAgentId : undefined,
      });
      const catalog = await getToolRegistryService().getCatalog(context, {
        includeSchemas: true,
      });

      expect(catalog.length).toBeGreaterThan(0);

      for (const descriptor of catalog) {
        expect(
          await getToolRegistryService().getDescriptorsByName({
            names: [descriptor.name],
            context,
          }),
        ).toEqual([descriptor]);
      }
    },
  );

  it('finds no tool the caller is not offered', async () => {
    const [memberContext, readOnlyContext] = await Promise.all([
      buildAiRunToolContext({ authority: MEMBER, agentId: undefined }),
      buildAiRunToolContext({ authority: MEMBER, agentId: readOnlyAgentId }),
    ]);
    const [memberCatalog, readOnlyCatalog] = await Promise.all([
      getToolRegistryService().getCatalog(memberContext),
      getToolRegistryService().getCatalog(readOnlyContext),
    ]);
    const readOnlyToolNames = new Set(readOnlyCatalog.map(({ name }) => name));
    const hiddenToolNames = memberCatalog
      .map(({ name }) => name)
      .filter((name) => !readOnlyToolNames.has(name));

    expect(hiddenToolNames).toEqual(
      expect.arrayContaining(['create_one_company', 'send_email']),
    );
    expect(
      await getToolRegistryService().getDescriptorsByName({
        names: hiddenToolNames,
        context: readOnlyContext,
      }),
    ).toEqual([]);
    expect(
      await getToolRegistryService().getDescriptorsByName({
        names: COMMON_PRELOAD_TOOLS,
        context: {
          ...memberContext,
          excludedToolNames: new Set(COMMON_PRELOAD_TOOLS),
        },
      }),
    ).toEqual([]);
  });

  it('does not list the tools of the workspace to preload the common ones', async () => {
    const workspaceToolListings = [
      getAppProviderByClassName<DatabaseToolProvider>('DatabaseToolProvider'),
      getAppProviderByClassName<LogicFunctionToolProvider>(
        'LogicFunctionToolProvider',
      ),
      getAppProviderByClassName<McpToolProvider>('McpToolProvider'),
    ].map((provider) => jest.spyOn(provider, 'generateDescriptors'));

    const descriptors = await getToolRegistryService().getDescriptorsByName({
      names: COMMON_PRELOAD_TOOLS,
      context: await buildAiRunToolContext({
        authority: MEMBER,
        agentId: undefined,
      }),
    });

    expect(descriptors.map(({ name }) => name)).toEqual(COMMON_PRELOAD_TOOLS);

    for (const workspaceToolListing of workspaceToolListings) {
      expect(workspaceToolListing).not.toHaveBeenCalled();
    }
  });
});
