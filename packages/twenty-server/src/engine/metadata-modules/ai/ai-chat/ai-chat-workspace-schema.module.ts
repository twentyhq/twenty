import { Module } from '@nestjs/common';

import { AiChatWorkspaceSchemaService } from 'src/engine/metadata-modules/ai/ai-chat/services/ai-chat-workspace-schema.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

// separate from AiChatModule so the MCP server can serve the schema card without the chat's dependencies
@Module({
  imports: [PermissionsModule, WorkspaceManyOrAllFlatEntityMapsCacheModule],
  providers: [AiChatWorkspaceSchemaService],
  exports: [AiChatWorkspaceSchemaService],
})
export class AiChatWorkspaceSchemaModule {}
