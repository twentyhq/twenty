import { isDefined } from 'twenty-shared/utils';

import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import {
  McpServerException,
  McpServerExceptionCode,
} from 'src/engine/metadata-modules/mcp-server/mcp-server.exception';
import { type McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';

// An application token only manages its own servers, as list_mcp_servers only shows those it reaches
export const assertCallerCanManageMcpServerOrThrow = async ({
  mcpServerService,
  id,
  context,
}: {
  mcpServerService: McpServerService;
  id: string;
  context: Pick<ToolContext, 'workspaceId' | 'application'>;
}): Promise<void> => {
  const mcpServer = await mcpServerService.findById(id, context.workspaceId);

  if (
    !isDefined(mcpServer) ||
    !canCallerReachApplication({
      callingApplication: context.application,
      applicationId: mcpServer.applicationId,
      operation: 'manage',
    })
  ) {
    throw new McpServerException(
      `MCP server ${id} not found`,
      McpServerExceptionCode.MCP_SERVER_NOT_FOUND,
    );
  }
};
