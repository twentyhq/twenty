import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MCP_SERVER_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-read-access-policy.constant';
import { McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';
import { toMcpServerToolResult } from 'src/engine/metadata-modules/mcp-server/tools/utils/to-mcp-server-tool-result.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { resolveToolCallerReachableApplications } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-caller-reachable-applications.util';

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

  constructor(
    private readonly mcpServerService: McpServerService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {
    super();
  }

  async execute({
    context,
  }: ToolExecuteArgs<typeof listMcpServersInputSchema>): Promise<ToolOutput> {
    const [workspaceMcpServers, reachableApplications] = await Promise.all([
      this.mcpServerService.findAll(context.workspaceId),
      resolveToolCallerReachableApplications({
        applicationAccessService: this.applicationAccessService,
        context,
        operation: 'read',
      }),
    ]);
    const mcpServers = workspaceMcpServers
      .filter(({ applicationId }) =>
        isApplicationReachable({ reachableApplications, applicationId }),
      )
      .map(toMcpServerToolResult);

    return {
      success: true,
      message: `Found ${mcpServers.length} MCP server(s)`,
      result: { mcpServers, count: mcpServers.length },
    };
  }
}
