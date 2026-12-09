import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MCP_SERVER_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-write-access-policy.constant';
import { McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';
import { assertCallerCanManageMcpServerOrThrow } from 'src/engine/metadata-modules/mcp-server/tools/utils/assert-caller-can-manage-mcp-server-or-throw.util';
import { toMcpServerToolResult } from 'src/engine/metadata-modules/mcp-server/tools/utils/to-mcp-server-tool-result.util';

const deleteMcpServerInputSchema = z.object({
  id: z.uuid().describe('MCP server ID, from list_mcp_servers'),
});

@DefineTool({
  name: 'delete_mcp_server',
  category: ToolCategory.MCP_SERVER,
  accessPolicy: MCP_SERVER_WRITE_ACCESS_POLICY,
  icon: 'IconSparkles',
  isDestructive: true,
  description:
    'Remove an MCP server and its tools. Agents and workflow steps using them stop working. To pause it instead, set isActive to false with update_mcp_server.',
})
export class DeleteMcpServerTool extends BaseTool<
  typeof deleteMcpServerInputSchema
> {
  readonly inputSchema = deleteMcpServerInputSchema;

  constructor(private readonly mcpServerService: McpServerService) {
    super();
  }

  async execute({
    input: { id },
    context,
  }: ToolExecuteArgs<typeof deleteMcpServerInputSchema>): Promise<ToolOutput> {
    await assertCallerCanManageMcpServerOrThrow({
      mcpServerService: this.mcpServerService,
      id,
      context,
    });

    const mcpServer = await this.mcpServerService.delete(
      id,
      context.workspaceId,
    );

    return {
      success: true,
      message: `Removed the MCP server "${mcpServer.label}"`,
      result: toMcpServerToolResult(mcpServer),
    };
  }
}
