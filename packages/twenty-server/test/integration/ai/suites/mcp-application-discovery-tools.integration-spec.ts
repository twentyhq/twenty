import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { ToolCategory } from 'twenty-shared/ai';

import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const UNKNOWN_UNIVERSAL_IDENTIFIER = '6f3c1f0e-7f0b-4f0e-9a55-0d8f6f1b7c21';

describe('MCP application discovery tools (integration)', () => {
  it('should let an admin browse the marketplace and list installed applications', async () => {
    const catalog = await getMcpToolCatalog({
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(catalog[ToolCategory.APPLICATION].map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'get_marketplace_application',
        'list_applications',
        'search_marketplace',
      ]),
    );

    const output = await executeToolThroughMcp<{
      applications: { universalIdentifier: string }[];
    }>({ toolName: 'list_applications', toolArguments: {} });

    expect(output.success).toBe(true);
    expect(
      output.result?.applications.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    ).toContain(TWENTY_STANDARD_APPLICATION.universalIdentifier);
  });

  it('should let a member without the Workspace Apps permission only browse', async () => {
    const catalog = await getMcpToolCatalog({
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(
      catalog[ToolCategory.APPLICATION].map(({ name }) => name).sort(),
    ).toEqual(['get_marketplace_application', 'search_marketplace']);

    const result = await callMcpTool({
      toolName: 'execute_tool',
      toolArguments: { toolName: 'list_applications', arguments: {} },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(true);
    expect(JSON.parse(result.content[0].text)).toMatchObject({
      success: false,
      message: expect.stringContaining(
        'Tool "list_applications" needs the "Workspace Apps"',
      ),
    });
  });

  it('should not describe a listing Twenty has not reviewed', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'get_marketplace_application',
      toolArguments: { universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER },
    });

    expect(output).toMatchObject({
      success: false,
      message: 'No reviewed marketplace listing has this identifier',
    });
  });
});
