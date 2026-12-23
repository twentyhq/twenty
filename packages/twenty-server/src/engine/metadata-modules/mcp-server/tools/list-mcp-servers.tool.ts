import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MCP_SERVER_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-read-access-policy.constant';
import { McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';
import { toMcpServerToolResult } from 'src/engine/metadata-modules/mcp-server/tools/utils/to-mcp-server-tool-result.util';

const listMcpServersInputSchema = z.strictObject({});

@DefineTool({
  name: 'list_mcp_servers',
  category: ToolCategory.MCP_SERVER,
  accessPolicy: MCP_SERVER_READ_ACCESS_POLICY,
  icon: 'IconSparkles',
  isReadOnly: true,
  description:
    'List the external MCP servers connected to the workspace, with their tool names and last sync status.',
})
export class ListMcpServersTool extends BaseTool<
  typeof listMcpServersInputSchema
> {
  readonly inputSchema = listMcpServersInputSchema;

  constructor(private readonly mcpServerService: McpServerService) {
    super();
  }

  async execute({
    context: { workspaceId, application, authContext },
  }: ToolExecuteArgs<typeof listMcpServersInputSchema>): Promise<ToolOutput> {
    const mcpServers = (await this.mcpServerService.findAll(workspaceId))
      .filter((mcpServer) =>
        canCallerReachApplication({
          callingApplication: application,
          applicationId: mcpServer.applicationId,
          operation: 'read',
          workspaceCustomApplicationId:
            authContext?.workspace.workspaceCustomApplicationId,
        }),
      )
      .map(toMcpServerToolResult);

    return {
      success: true,
      message: `Found ${mcpServers.length} MCP server(s)`,
      result: { mcpServers, count: mcpServers.length },
    };
  }
}
