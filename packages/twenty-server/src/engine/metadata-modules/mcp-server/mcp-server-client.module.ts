import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SecureHttpClientModule } from 'src/engine/core-modules/secure-http-client/secure-http-client.module';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { ConnectedAccountTokenEncryptionModule } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { McpServerEntity } from 'src/engine/metadata-modules/mcp-server/entities/mcp-server.entity';
import { SyncMcpServerToolsJob } from 'src/engine/metadata-modules/mcp-server/jobs/sync-mcp-server-tools.job';
import { McpServerToolSyncListener } from 'src/engine/metadata-modules/mcp-server/listeners/mcp-server-tool-sync.listener';
import { McpServerClientService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-client.service';
import { McpServerConnectedAccountService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-connected-account.service';
import { McpServerToolCallService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-call.service';
import { McpServerToolSyncService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-sync.service';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { RefreshTokensManagerModule } from 'src/modules/connected-account/refresh-tokens-manager/connected-account-refresh-tokens-manager.module';

@Module({
  imports: [
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    ConnectedAccountTokenEncryptionModule,
    RefreshTokensManagerModule,
    SecureHttpClientModule,
    TypeOrmModule.forFeature([McpServerEntity, ConnectedAccountEntity]),
  ],
  providers: [
    provideWorkspaceScopedRepository(McpServerEntity),
    McpServerClientService,
    McpServerConnectedAccountService,
    McpServerToolSyncService,
    McpServerToolCallService,
    McpServerToolSyncListener,
    SyncMcpServerToolsJob,
  ],
  exports: [
    McpServerClientService,
    McpServerToolSyncService,
    McpServerToolCallService,
  ],
})
export class McpServerClientModule {}
