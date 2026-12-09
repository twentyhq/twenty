import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MCP_SERVER_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-write-access-policy.constant';
import { McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';
import { assertCallerCanManageMcpServerOrThrow } from 'src/engine/metadata-modules/mcp-server/tools/utils/assert-caller-can-manage-mcp-server-or-throw.util';
import { buildMcpServerToolOutput } from 'src/engine/metadata-modules/mcp-server/tools/utils/build-mcp-server-tool-output.util';

const syncMcpServerToolsInputSchema = z.object({
  id: z.uuid().describe('MCP server ID, from list_mcp_servers'),
});

@DefineTool({
  name: 'sync_mcp_server_tools',
  category: ToolCategory.MCP_SERVER,
  accessPolicy: MCP_SERVER_WRITE_ACCESS_POLICY,
  icon: 'IconRefresh',
  description:
    "Refresh an MCP server's tool list from the server, for example after the user signed in or the server added tools.",
})
export class SyncMcpServerToolsTool extends BaseTool<
  typeof syncMcpServerToolsInputSchema
> {
  readonly inputSchema = syncMcpServerToolsInputSchema;

  constructor(private readonly mcpServerService: McpServerService) {
    super();
  }

  async execute({
    input: { id },
    context,
  }: ToolExecuteArgs<
    typeof syncMcpServerToolsInputSchema
  >): Promise<ToolOutput> {
    const { workspaceId, userWorkspaceId } = context;

    await assertCallerCanManageMcpServerOrThrow({
      mcpServerService: this.mcpServerService,
      id,
      context,
    });

    const mcpServer = await this.mcpServerService.syncTools({
      id,
      workspaceId,
      userWorkspaceId,
    });

    return buildMcpServerToolOutput({ mcpServer, action: 'Synced' });
  }
}
