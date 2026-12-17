import { Module } from '@nestjs/common';

import { McpCoreController } from 'src/engine/api/mcp/controllers/mcp-core.controller';
import { McpAppService } from 'src/engine/api/mcp/services/mcp-app.service';
import { McpInstructionBuilderService } from 'src/engine/api/mcp/services/mcp-instruction-builder.service';
import { McpProtocolService } from 'src/engine/api/mcp/services/mcp-protocol.service';
import { McpSkillService } from 'src/engine/api/mcp/services/mcp-skill.service';
import { McpToolExecutorService } from 'src/engine/api/mcp/services/mcp-tool-executor.service';
import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { FileTextExtractionModule } from 'src/engine/core-modules/file-text-extraction/file-text-extraction.module';
import { ToolProviderModule } from 'src/engine/core-modules/tool-provider/tool-provider.module';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { FrontComponentModule } from 'src/engine/metadata-modules/front-component/front-component.module';
import { SkillModule } from 'src/engine/metadata-modules/skill/skill.module';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';

import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ApiKeyModule,
    MetricsModule,
    TokenModule,
    FileModule,
    FileTextExtractionModule,
    WorkspaceCacheStorageModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    ToolProviderModule,
    FrontComponentModule,
    SkillModule,
    WorkspaceCacheModule,
  ],
  controllers: [McpCoreController],
  providers: [
    JwtAuthGuard,
    McpAppService,
    McpInstructionBuilderService,
    McpProtocolService,
    McpSkillService,
    McpToolExecutorService,
  ],
})
export class McpModule {}
