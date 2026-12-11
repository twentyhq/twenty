import { isNonEmptyString } from '@sniptt/guards';
import { gql } from 'graphql-tag';
import request from 'supertest';
import { generateApiKeyToken } from 'test/integration/graphql/utils/generate-api-key-token.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { ToolCategory } from 'twenty-shared/ai';

const baseUrl = `http://localhost:${APP_PORT}`;

const META_MODE_PATH = '/mcp?mode=meta';

const GENERIC_MODE_PATH = '/mcp';

const DIRECT_MODE_PATH = '/mcp?mode=direct';

const postMcp = (body: object, bearer: string, path = META_MODE_PATH) =>
  request(baseUrl)
    .post(path)
    .set('Authorization', `Bearer ${bearer}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(JSON.stringify(body));

const callMcpTool = async (
  bearer: string,
  toolName: string,
  toolArguments: object,
  path = META_MODE_PATH,
) => {
  const response = await postMcp(
    {
      jsonrpc: '2.0',
      method: 'tools/call',
      params: { name: toolName, arguments: toolArguments },
      id: '1',
    },
    bearer,
    path,
  ).expect(200);

  return response.body.result as {
    content: { type: string; text: string }[];
    isError: boolean;
  };
};

const getToolCatalog = async (
  bearer: string,
): Promise<Record<string, { name: string; description: string }[]>> => {
  const result = await callMcpTool(bearer, 'get_tool_catalog', {});

  expect(result.isError).toBe(false);

  return JSON.parse(result.content[0].text).catalog;
};

const READ_ONLY_TOOL_NAME_PATTERN = /^(find_|list_|get_|search_)/;

// Dispatch failures come from execute_tool gating or the registry, not the tool itself; their exact wording is
// pinned by the unknown-tools control test below, so drift fails loudly
const DISPATCH_FAILURE_MESSAGE_PATTERN =
  /^Tool ".+" (not found|is not available)$/;

const isDispatchFailure = (result: {
  content: { type: string; text: string }[];
}): boolean => {
  let output: { success?: boolean; message?: string };

  try {
    output = JSON.parse(result.content[0].text);
  } catch {
    return false;
  }

  return (
    output.success === false &&
    DISPATCH_FAILURE_MESSAGE_PATTERN.test(output.message ?? '')
  );
};

// Adding a category here must be a conscious decision, not silent drift
const EXPECTED_CATEGORIES_WITHOUT_READ_ONLY_TOOLS: string[] = [];

const listMcpTools = async (
  bearer: string,
  path: string,
): Promise<
  {
    name: string;
    title?: string;
    description?: string;
    inputSchema: { type?: string };
    annotations?: {
      title?: string;
      readOnlyHint: boolean;
      openWorldHint: boolean;
      destructiveHint: boolean;
    };
  }[]
> => {
  const response = await postMcp(
    { jsonrpc: '2.0', method: 'tools/list', id: '1' },
    bearer,
    path,
  ).expect(200);

  return response.body.result.tools;
};

const MENTIONED_TOOL_NAME_PATTERN =
  /\b(?:find|get|list|search|create|update|delete|upsert|merge|restore|destroy|duplicate|load|learn|execute|run|send|draft|place|preview|publish|inspect|validate|compute|activate|deactivate|share|assign|complete|save|sync|propose)_[a-z0-9_]*[a-z0-9]\b/g;

// Per-object record tools are reachable by name in every mode, even when not listed
const PER_OBJECT_RECORD_TOOL_NAME_PATTERN =
  /^(find_many|find_one|group_by|create_one|create_many|update_one|update_many|upsert_many|delete_one|delete_many|merge_many|restore_many|destroy_many)_/;

// Named on purpose although unlisted: the meta-tools (to steer away from them) and the chat-only approval tool
const UNLISTED_TOOL_NAMES_ALLOWED_IN_TEXT = [
  'learn_tools',
  'execute_tool',
  'get_tool_catalog',
  'propose_tool_call',
];

const findUnlistedToolNames = ({
  texts,
  listedToolNames,
}: {
  texts: string[];
  listedToolNames: string[];
}): string[] => {
  const mentionedToolNames = new Set(
    texts.flatMap((text) => text.match(MENTIONED_TOOL_NAME_PATTERN) ?? []),
  );

  return [...mentionedToolNames]
    .filter(
      (toolName) =>
        !listedToolNames.includes(toolName) &&
        !PER_OBJECT_RECORD_TOOL_NAME_PATTERN.test(toolName) &&
        !UNLISTED_TOOL_NAMES_ALLOWED_IN_TEXT.includes(toolName),
    )
    .sort();
};

const META_MODE_TOOL_NAMES = [
  'execute_tool',
  'get_tool_catalog',
  'get_workspace_schema',
  'learn_tools',
  'list_object_metadata_names',
  'list_skills',
  'load_skills',
  'search_help_center',
  'search_records',
];

const createApiKeyToken = async (roleId: string): Promise<string> => {
  const createResponse = await makeMetadataApiRequest({
    query: gql`
      mutation CreateApiKey($input: CreateApiKeyInput!) {
        createApiKey(input: $input) {
          id
        }
      }
    `,
    variables: {
      input: {
        name: `MCP catalog test key ${roleId}`,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        roleId,
      },
    },
  });

  const apiKeyId = createResponse.body.data?.createApiKey?.id;

  jestExpectToBeDefined(apiKeyId);
  createdApiKeyIds.push(apiKeyId);

  const tokenResponse = await generateApiKeyToken({
    apiKeyId,
    accessToken: APPLE_JANE_ADMIN_ACCESS_TOKEN,
  });

  const token = tokenResponse.body.data?.generateApiKeyToken?.token;

  jestExpectToBeDefined(token);

  return token;
};

const createdApiKeyIds: string[] = [];

describe('MCP tool catalog (integration)', () => {
  let adminApiKeyToken: string;
  let restrictedApiKeyToken: string;
  let restrictedRoleId: string;

  beforeAll(async () => {
    const rolesResponse = await makeMetadataApiRequest({
      query: gql`
        query GetRoles {
          getRoles {
            id
            label
          }
        }
      `,
    });

    const adminRoleId = rolesResponse.body.data?.getRoles?.find(
      (role: { label: string }) => role.label === 'Admin',
    )?.id;

    jestExpectToBeDefined(adminRoleId);

    const { data: restrictedRoleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'MCP Catalog Restricted Role',
        description: 'API-key role without settings permissions',
        icon: 'IconKey',
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: false,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: true,
      },
    });

    restrictedRoleId = restrictedRoleData?.createOneRole?.id as string;
    jestExpectToBeDefined(restrictedRoleId);

    adminApiKeyToken = await createApiKeyToken(adminRoleId);
    restrictedApiKeyToken = await createApiKeyToken(restrictedRoleId);
  });

  afterAll(async () => {
    for (const apiKeyId of createdApiKeyIds) {
      await testDataSource
        .query('DELETE FROM core."apiKey" WHERE id = $1', [apiKeyId])
        .catch(() => {});
    }

    if (restrictedRoleId) {
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: restrictedRoleId },
      });
    }
  });

  describe('catalog contract', () => {
    it('should dispatch one read-only tool per advertised category through execute_tool', async () => {
      const catalog = await getToolCatalog(adminApiKeyToken);
      const categories = Object.keys(catalog);

      expect(categories.length).toBeGreaterThan(0);

      const categoriesWithoutReadOnlyTool: string[] = [];

      for (const category of categories) {
        const readOnlyCandidates = catalog[category]
          .filter((tool) => READ_ONLY_TOOL_NAME_PATTERN.test(tool.name))
          .slice(0, 3);

        if (readOnlyCandidates.length === 0) {
          // A write-only category has nothing safe to dispatch in CI
          categoriesWithoutReadOnlyTool.push(category);
          continue;
        }

        let dispatched = false;

        for (const candidate of readOnlyCandidates) {
          const result = await callMcpTool(adminApiKeyToken, 'execute_tool', {
            toolName: candidate.name,
            arguments: {},
          });

          // A tool may return a structured failure on empty arguments; only a dispatch failure means it is unwired
          if (!isDispatchFailure(result)) {
            dispatched = true;
            break;
          }
        }

        expect({ category, dispatched }).toEqual({
          category,
          dispatched: true,
        });
      }

      // Exact equality so gaining or losing a skipped category forces updating the exception list
      expect([...categoriesWithoutReadOnlyTool].sort()).toEqual(
        EXPECTED_CATEGORIES_WITHOUT_READ_ONLY_TOOLS,
      );
    });

    it('should report unknown tools as dispatch failures', async () => {
      const result = await callMcpTool(adminApiKeyToken, 'execute_tool', {
        toolName: 'definitely_not_a_registered_tool',
        arguments: {},
      });

      expect(result.isError).toBe(true);
      expect(isDispatchFailure(result)).toBe(true);
    });
  });

  describe('permission gating', () => {
    it('should expose role tools to an admin-bound API key', async () => {
      const catalog = await getToolCatalog(adminApiKeyToken);

      jestExpectToBeDefined(catalog[ToolCategory.ROLE]);

      const roleToolNames = catalog[ToolCategory.ROLE].map((tool) => tool.name);

      expect(roleToolNames).toEqual(
        expect.arrayContaining(['list_roles', 'create_role', 'update_role']),
      );
    });

    it('should hide role tools from an API key without settings permissions', async () => {
      const catalog = await getToolCatalog(restrictedApiKeyToken);

      expect(catalog[ToolCategory.ROLE]).toBeUndefined();

      const allToolNames = Object.values(catalog)
        .flat()
        .map((tool) => tool.name);

      expect(allToolNames).not.toEqual(expect.arrayContaining(['create_role']));

      // Proves the empty ROLE category is gating rather than a broken catalog
      expect(catalog[ToolCategory.DATABASE_CRUD]?.length).toBeGreaterThan(0);
    });
  });

  describe('generic mode (default)', () => {
    it('should list record tools and every workspace-independent tool, without per-object tools or meta-tools', async () => {
      const toolNames = (
        await listMcpTools(adminApiKeyToken, GENERIC_MODE_PATH)
      ).map((tool) => tool.name);

      expect(toolNames).toEqual(
        expect.arrayContaining([
          'find_records',
          'group_records',
          'create_records',
          'update_record',
          'update_records',
          'upsert_records',
          'delete_records',
          'merge_records',
          'search_records',
          'get_field_metadata',
          'get_workspace_schema',
          'list_object_metadata_names',
          'list_workflows',
          'create_complete_workflow',
          'create_complete_dashboard',
          'list_views',
          'list_webhooks',
        ]),
      );

      for (const unlistedToolName of [
        'find_many_companies',
        'create_one_person',
        'http_request',
        'get_tool_catalog',
        'learn_tools',
        'execute_tool',
      ]) {
        expect(toolNames).not.toContain(unlistedToolName);
      }
    });

    it('should flag the tools that overwrite, delete or send as destructive', async () => {
      const destructiveHintByToolName = Object.fromEntries(
        (await listMcpTools(adminApiKeyToken, GENERIC_MODE_PATH)).map(
          (tool) => [tool.name, tool.annotations?.destructiveHint],
        ),
      );

      expect(destructiveHintByToolName).toMatchObject({
        create_records: false,
        update_record: true,
        update_records: true,
        upsert_records: true,
        delete_records: true,
        merge_records: true,
        create_object_metadata: false,
        update_object_metadata: true,
        delete_object_metadata: true,
        create_complete_workflow: false,
        delete_workflow: true,
        create_draft_from_workflow_version: true,
        save_campaign: true,
        send_email: true,
        send_campaign_test: true,
        list_views: false,
      });
    });

    it('should flag only the tools that reach outside the workspace as open world', async () => {
      const openWorldHintByToolName = Object.fromEntries(
        (await listMcpTools(adminApiKeyToken, GENERIC_MODE_PATH)).map(
          (tool) => [tool.name, tool.annotations?.openWorldHint],
        ),
      );

      expect(openWorldHintByToolName).toMatchObject({
        send_email: true,
        find_records: false,
        create_records: false,
        delete_records: false,
        create_object_metadata: false,
      });
    });

    it('should mark the tools that change nothing as read-only', async () => {
      const readOnlyHintByToolName = Object.fromEntries(
        (await listMcpTools(adminApiKeyToken, GENERIC_MODE_PATH)).map(
          (tool) => [tool.name, tool.annotations?.readOnlyHint],
        ),
      );

      expect(readOnlyHintByToolName).toMatchObject({
        find_records: true,
        create_records: false,
        get_object_metadata: true,
        get_field_metadata: true,
        list_views: true,
        list_workflows: true,
        search_help_center: true,
        search_records: true,
        create_object_metadata: false,
        update_object_metadata: false,
        run_workflow_version: false,
      });
    });

    it('should give every tool a title', async () => {
      const tools = await listMcpTools(adminApiKeyToken, GENERIC_MODE_PATH);

      expect(tools.filter((tool) => !isNonEmptyString(tool.title))).toEqual([]);
      expect(
        tools.filter((tool) => tool.annotations?.title !== tool.title),
      ).toEqual([]);
      expect(
        Object.fromEntries(tools.map((tool) => [tool.name, tool.title])),
      ).toMatchObject({
        find_records: 'Find Records',
        get_object_metadata: 'Get Object Metadata',
        search_help_center: 'Search Help Center',
      });
    });

    it('should list the same record tools to a restricted API key', async () => {
      const toolNames = (
        await listMcpTools(restrictedApiKeyToken, GENERIC_MODE_PATH)
      ).map((tool) => tool.name);

      expect(toolNames).toEqual(
        expect.arrayContaining(['find_records', 'create_records']),
      );
    });

    it('should find records of an object named in singular or plural', async () => {
      for (const objectName of ['company', 'companies']) {
        const result = await callMcpTool(
          adminApiKeyToken,
          'find_records',
          { objectName, select: ['id'], limit: 1 },
          GENERIC_MODE_PATH,
        );

        expect(result.isError).toBe(false);
      }
    });

    it('should apply the filter passed to find_records', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'find_records',
        {
          objectName: 'company',
          select: ['id'],
          filter: { name: { eq: 'definitely-not-an-existing-company' } },
        },
        GENERIC_MODE_PATH,
      );

      expect(result.isError).toBe(false);
      expect(Number(JSON.parse(result.content[0].text).result.count)).toBe(0);
    });

    it('should refuse a write the role does not allow', async () => {
      const result = await callMcpTool(
        restrictedApiKeyToken,
        'create_records',
        { objectName: 'company', records: [{ name: 'Not allowed' }] },
        GENERIC_MODE_PATH,
      );

      expect(result.isError).toBe(true);
      expect(JSON.parse(result.content[0].text).message).toBe(
        'Operation "create_many" is not available on "company"',
      );
    });

    it('should suggest object names for an unknown object', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'find_records',
        { objectName: 'compnies', select: ['id'] },
        GENERIC_MODE_PATH,
      );

      expect(result.isError).toBe(true);
      expect(JSON.parse(result.content[0].text).error).toContain(
        'Did you mean: companies',
      );
    });

    it('should run a per-object name as the generic record tool bound to its object', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'find_many_companies',
        { limit: 1, select: ['id'], filter: { name: { ilike: '%' } } },
        GENERIC_MODE_PATH,
      );

      expect(result.isError).toBe(false);
      expect(JSON.parse(result.content[0].text).result.records).toHaveLength(1);

      const invalidResult = await callMcpTool(
        adminApiKeyToken,
        'find_many_companies',
        { limit: 1 },
        GENERIC_MODE_PATH,
      );

      expect(invalidResult.isError).toBe(true);
      expect(JSON.parse(invalidResult.content[0].text).message).toBe(
        'Invalid arguments for find_records',
      );

      const flatFilterResult = await callMcpTool(
        adminApiKeyToken,
        'find_many_companies',
        { select: ['id'], name: { ilike: '%' } },
        GENERIC_MODE_PATH,
      );

      expect(flatFilterResult.isError).toBe(true);
      expect(JSON.parse(flatFilterResult.content[0].text).error).toContain(
        'Unrecognized key: "name"',
      );
    });

    it('should keep running a renamed tool under its old name', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'get_views',
        { objectName: 'company', limit: 1 },
        GENERIC_MODE_PATH,
      );

      expect(result.isError).toBe(false);
      expect(JSON.parse(result.content[0].text)).toMatchObject({
        success: true,
      });
    });

    it('should keep running a renamed tool under its old name', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'get_views',
        { objectName: 'company', limit: 1 },
        GENERIC_MODE_PATH,
      );

      expect(result.isError).toBe(false);
      expect(JSON.parse(result.content[0].text)).toMatchObject({
        success: true,
      });
    });

    it('should keep execute_tool callable for clients that listed it earlier', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'execute_tool',
        { toolName: 'list_workflows', arguments: {} },
        GENERIC_MODE_PATH,
      );

      expect(isDispatchFailure(result)).toBe(false);
    });

    it('should describe the workspace schema in one call', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'get_workspace_schema',
        {},
        GENERIC_MODE_PATH,
      );

      expect(result.isError).toBeFalsy();

      const { schema } = JSON.parse(result.content[0].text);

      expect(schema).toContain('## Workspace Schema');
      expect(schema).toMatch(/^- company \(Companies[^)]*\): .*name TEXT/m);
    });

    it('should not name workspace objects in the instructions', async () => {
      const response = await postMcp(
        {
          jsonrpc: '2.0',
          method: 'initialize',
          id: '1',
          params: {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'integration-test', version: '1.0.0' },
          },
        },
        adminApiKeyToken,
        GENERIC_MODE_PATH,
      ).expect(200);

      expect(response.body.result.instructions).toContain('find_records');
      expect(response.body.result.instructions).toContain(
        'get_workspace_schema()',
      );
      expect(response.body.result.instructions).not.toContain(
        'Available objects:',
      );
    });

    it('should only name tools that are listed, in the instructions and in tool descriptions', async () => {
      const tools = await listMcpTools(adminApiKeyToken, GENERIC_MODE_PATH);

      const initializeResponse = await postMcp(
        {
          jsonrpc: '2.0',
          method: 'initialize',
          id: '1',
          params: {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'integration-test', version: '1.0.0' },
          },
        },
        adminApiKeyToken,
        GENERIC_MODE_PATH,
      ).expect(200);

      expect(
        findUnlistedToolNames({
          texts: [
            initializeResponse.body.result.instructions,
            ...tools.map((tool) => tool.description ?? ''),
            ...tools.map((tool) => JSON.stringify(tool.inputSchema)),
          ],
          listedToolNames: tools.map((tool) => tool.name),
        }),
      ).toEqual([]);
    });
  });

  describe('direct mode', () => {
    it('should list registry tools directly, without the meta-tools or MCP-excluded tools', async () => {
      const toolNames = (
        await listMcpTools(adminApiKeyToken, DIRECT_MODE_PATH)
      ).map((tool) => tool.name);

      expect(toolNames).toEqual(
        expect.arrayContaining([
          'find_many_companies',
          'search_help_center',
          'load_skills',
        ]),
      );

      for (const hiddenToolName of [
        'get_tool_catalog',
        'learn_tools',
        'execute_tool',
        'http_request',
      ]) {
        expect(toolNames).not.toContain(hiddenToolName);
      }
    });

    it('should declare an object root on every input schema', async () => {
      const tools = await listMcpTools(adminApiKeyToken, DIRECT_MODE_PATH);

      const toolsWithoutObjectRoot = tools
        .filter((tool) => tool.inputSchema.type !== 'object')
        .map((tool) => tool.name);

      expect(toolsWithoutObjectRoot).toEqual([]);
    });

    it('should call a listed tool by name', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'find_many_companies',
        { limit: 1, select: ['id'] },
        DIRECT_MODE_PATH,
      );

      expect(result.isError).toBe(false);
    });

    it('should refuse MCP-excluded tools called by name', async () => {
      const result = await callMcpTool(
        adminApiKeyToken,
        'http_request',
        {},
        DIRECT_MODE_PATH,
      );

      expect(result.isError).toBe(true);
      expect(isDispatchFailure(result)).toBe(true);
    });

    it('should mark database read tools read-only, creates non-destructive and other writes destructive', async () => {
      const annotationsByToolName = Object.fromEntries(
        (await listMcpTools(adminApiKeyToken, DIRECT_MODE_PATH)).map((tool) => [
          tool.name,
          tool.annotations,
        ]),
      );

      expect(annotationsByToolName.find_many_people).toMatchObject({
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
      });
      expect(annotationsByToolName.create_one_person).toMatchObject({
        readOnlyHint: false,
        openWorldHint: false,
        destructiveHint: false,
      });
      expect(annotationsByToolName.update_one_person).toMatchObject({
        readOnlyHint: false,
        openWorldHint: false,
        destructiveHint: true,
      });
    });

    it('should keep ?mode=meta on the meta-tools', async () => {
      const toolNames = (
        await listMcpTools(adminApiKeyToken, META_MODE_PATH)
      ).map((tool) => tool.name);

      expect([...toolNames].sort()).toEqual(META_MODE_TOOL_NAMES);

      const response = await postMcp(
        {
          jsonrpc: '2.0',
          method: 'tools/call',
          params: {
            name: 'find_many_companies',
            arguments: { limit: 1, select: ['id'] },
          },
          id: '1',
        },
        adminApiKeyToken,
      ).expect(200);

      expect(response.body.error?.message).toBe(
        'Unknown tool: find_many_companies',
      );
    });
  });
});
