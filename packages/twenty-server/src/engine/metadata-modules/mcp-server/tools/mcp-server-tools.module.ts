import { Module } from '@nestjs/common';

import { McpServerModule } from 'src/engine/metadata-modules/mcp-server/mcp-server.module';
import { CreateMcpServerTool } from 'src/engine/metadata-modules/mcp-server/tools/create-mcp-server.tool';
import { DeleteMcpServerTool } from 'src/engine/metadata-modules/mcp-server/tools/delete-mcp-server.tool';
import { ListMcpServersTool } from 'src/engine/metadata-modules/mcp-server/tools/list-mcp-servers.tool';
import { SyncMcpServerToolsTool } from 'src/engine/metadata-modules/mcp-server/tools/sync-mcp-server-tools.tool';
import { UpdateMcpServerTool } from 'src/engine/metadata-modules/mcp-server/tools/update-mcp-server.tool';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [McpServerModule, PermissionsModule],
  providers: [
    ListMcpServersTool,
    CreateMcpServerTool,
    UpdateMcpServerTool,
    SyncMcpServerToolsTool,
    DeleteMcpServerTool,
  ],
})
export class McpServerToolsModule {}
