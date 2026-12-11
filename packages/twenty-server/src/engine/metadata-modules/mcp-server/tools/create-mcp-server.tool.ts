import { CONNECTION_PROVIDER_SCOPES } from 'twenty-shared/application';
import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MCP_SERVER_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-write-access-policy.constant';
import { McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';
import { MCP_SERVER_NAME_DESCRIPTION } from 'src/engine/metadata-modules/mcp-server/tools/constants/mcp-server-name-description.constant';
import { MCP_SERVER_SIGN_IN_SCOPE_DESCRIPTION } from 'src/engine/metadata-modules/mcp-server/tools/constants/mcp-server-sign-in-scope-description.constant';
import { MCP_SERVER_URL_DESCRIPTION } from 'src/engine/metadata-modules/mcp-server/tools/constants/mcp-server-url-description.constant';
import { buildMcpServerToolOutput } from 'src/engine/metadata-modules/mcp-server/tools/utils/build-mcp-server-tool-output.util';

const createMcpServerInputSchema = z.strictObject({
  name: z.string().describe(MCP_SERVER_NAME_DESCRIPTION),
  label: z.string().min(1).describe('Display name, e.g. "Linear"'),
  url: z.url().describe(MCP_SERVER_URL_DESCRIPTION),
  signInScope: z
    .enum(CONNECTION_PROVIDER_SCOPES)
    .optional()
    .describe(MCP_SERVER_SIGN_IN_SCOPE_DESCRIPTION),
});

@DefineTool({
  name: 'create_mcp_server',
  category: ToolCategory.MCP_SERVER,
  accessPolicy: MCP_SERVER_WRITE_ACCESS_POLICY,
  icon: 'IconSparkles',
  description:
    'Connect an external MCP server and sync its tools, so agents and workflows can call them. If the server needs a sign-in, the result says so: the user signs in from Settings, then run sync_mcp_server_tools.',
})
export class CreateMcpServerTool extends BaseTool<
  typeof createMcpServerInputSchema
> {
  readonly inputSchema = createMcpServerInputSchema;

  constructor(private readonly mcpServerService: McpServerService) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId },
  }: ToolExecuteArgs<typeof createMcpServerInputSchema>): Promise<ToolOutput> {
    const mcpServer = await this.mcpServerService.create(
      input,
      workspaceId,
      userWorkspaceId,
    );

    return buildMcpServerToolOutput({
      mcpServer,
      action: 'Connected',
    });
  }
}
