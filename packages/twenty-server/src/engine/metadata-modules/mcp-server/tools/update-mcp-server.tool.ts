import { CONNECTION_PROVIDER_SCOPES } from 'twenty-shared/application';
import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MCP_SERVER_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-write-access-policy.constant';
import { McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';
import { assertCallerCanManageMcpServerOrThrow } from 'src/engine/metadata-modules/mcp-server/tools/utils/assert-caller-can-manage-mcp-server-or-throw.util';
import { MCP_SERVER_NAME_DESCRIPTION } from 'src/engine/metadata-modules/mcp-server/tools/constants/mcp-server-name-description.constant';
import { MCP_SERVER_SIGN_IN_SCOPE_DESCRIPTION } from 'src/engine/metadata-modules/mcp-server/tools/constants/mcp-server-sign-in-scope-description.constant';
import { MCP_SERVER_URL_DESCRIPTION } from 'src/engine/metadata-modules/mcp-server/tools/constants/mcp-server-url-description.constant';
import { buildMcpServerToolOutput } from 'src/engine/metadata-modules/mcp-server/tools/utils/build-mcp-server-tool-output.util';

const updateMcpServerInputSchema = z.object({
  id: z.uuid().describe('MCP server ID, from list_mcp_servers'),
  name: z.string().optional().describe(MCP_SERVER_NAME_DESCRIPTION),
  label: z.string().min(1).optional().describe('Display name'),
  url: z.url().optional().describe(MCP_SERVER_URL_DESCRIPTION),
  isActive: z
    .boolean()
    .optional()
    .describe('Set false to stop offering its tools without removing it.'),
  signInScope: z
    .enum(CONNECTION_PROVIDER_SCOPES)
    .optional()
    .describe(MCP_SERVER_SIGN_IN_SCOPE_DESCRIPTION),
});

@DefineTool({
  name: 'update_mcp_server',
  category: ToolCategory.MCP_SERVER,
  accessPolicy: MCP_SERVER_WRITE_ACCESS_POLICY,
  icon: 'IconSparkles',
  isDestructive: true,
  description:
    'Update an MCP server. Only the provided properties change. Changing the url or sign-in resyncs its tools, and workflow steps using tools that disappear stop working.',
})
export class UpdateMcpServerTool extends BaseTool<
  typeof updateMcpServerInputSchema
> {
  readonly inputSchema = updateMcpServerInputSchema;

  constructor(private readonly mcpServerService: McpServerService) {
    super();
  }

  async execute({
    input: { id, ...update },
    context,
  }: ToolExecuteArgs<typeof updateMcpServerInputSchema>): Promise<ToolOutput> {
    const { workspaceId, userWorkspaceId } = context;

    await assertCallerCanManageMcpServerOrThrow({
      mcpServerService: this.mcpServerService,
      id,
      context,
    });

    const mcpServer = await this.mcpServerService.update(
      { id, update },
      workspaceId,
      userWorkspaceId,
    );

    return buildMcpServerToolOutput({ mcpServer, action: 'Updated' });
  }
}
