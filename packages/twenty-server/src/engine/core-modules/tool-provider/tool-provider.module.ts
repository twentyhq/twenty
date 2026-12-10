import { FrontComponentToolProvider } from 'src/engine/core-modules/tool-provider/providers/front-component-tool.provider';
import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { FilesFieldModule } from 'src/engine/core-modules/file/files-field/files-field.module';
import { RecordCrudModule } from 'src/engine/core-modules/record-crud/record-crud.module';
import { TOOL_PROVIDERS } from 'src/engine/core-modules/tool-provider/constants/tool-providers.token';
import { ActionToolProvider } from 'src/engine/core-modules/tool-provider/providers/action-tool.provider';
import { DatabaseToolProvider } from 'src/engine/core-modules/tool-provider/providers/database-tool.provider';
import { LogicFunctionToolProvider } from 'src/engine/core-modules/tool-provider/providers/logic-function-tool.provider';
import { McpToolProvider } from 'src/engine/core-modules/tool-provider/providers/mcp-tool.provider';
import { WorkflowToolProvider } from 'src/engine/core-modules/tool-provider/providers/workflow-tool.provider';
import { DefinedToolRegistryService } from 'src/engine/core-modules/tool-provider/services/defined-tool-registry.service';
import { RecordFilesResolverService } from 'src/engine/core-modules/tool-provider/services/record-files-resolver.service';
import { ToolExecutorService } from 'src/engine/core-modules/tool-provider/services/tool-executor.service';
import { ToolModule } from 'src/engine/core-modules/tool/tool.module';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { McpServerToolsModule } from 'src/engine/metadata-modules/mcp-server/tools/mcp-server-tools.module';
import { SkillToolsModule } from 'src/engine/metadata-modules/skill/tools/skill-tools.module';
import { AgentToolsModule } from 'src/engine/metadata-modules/ai/ai-agent/tools/agent-tools.module';
import { AgentChatToolsModule } from 'src/engine/metadata-modules/ai/ai-chat/tools/agent-chat-tools.module';
import { ApplicationTranslationCatalogModule } from 'src/engine/metadata-modules/application-translation-catalog/application-translation-catalog.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { McpServerClientModule } from 'src/engine/metadata-modules/mcp-server/mcp-server-client.module';
import { NavigationMenuItemToolsModule } from 'src/engine/metadata-modules/navigation-menu-item/tools/navigation-menu-item-tools.module';
import { MetadataToolsModule } from 'src/engine/metadata-modules/object-metadata/tools/metadata-tools.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceSchemaCardService } from 'src/engine/core-modules/tool-provider/services/workspace-schema-card.service';
import { RecordSharingToolsModule } from 'src/engine/permissions/record-share/tools/record-sharing-tools.module';
import { SearchToolsModule } from 'src/engine/core-modules/search/tools/search-tools.module';
import { RelatedRecordPathToolsModule } from 'src/engine/metadata-modules/related-record-path/tools/related-record-path-tools.module';
import { RoleToolsModule } from 'src/engine/metadata-modules/role/tools/role-tools.module';
import { FrontComponentToolsModule } from 'src/engine/metadata-modules/front-component/tools/front-component-tools.module';
import { ViewToolsModule } from 'src/engine/metadata-modules/view/tools/view-tools.module';
import { WebhookToolsModule } from 'src/engine/metadata-modules/webhook/tools/webhook-tools.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { DashboardToolsModule } from 'src/modules/dashboard/tools/dashboard-tools.module';
import { EmailingModule } from 'src/modules/emailing/emailing.module';

import { ToolIndexResolver } from './resolvers/tool-index.resolver';
import { ToolRegistryService } from './services/tool-registry.service';

// Global tokens avoid circular imports through AiAgentExecutionModule.

@Module({
  imports: [
    DiscoveryModule,
    ApplicationTranslationCatalogModule,
    ToolModule,
    RecordCrudModule,
    FeatureFlagModule,
    FilesFieldModule,
    PermissionsModule,
    RecordSharingToolsModule,
    ViewToolsModule,
    FrontComponentToolsModule,
    WorkspaceCacheModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    McpServerClientModule,
    NavigationMenuItemToolsModule,
    WebhookToolsModule,
    RoleToolsModule,
    RelatedRecordPathToolsModule,
    AgentToolsModule,
    McpServerToolsModule,
    SkillToolsModule,
    AgentChatToolsModule,
    MetadataToolsModule,
    SearchToolsModule,
    DashboardToolsModule,
    EmailingModule,
    TypeOrmModule.forFeature([UserEntity, FileEntity]),
  ],
  providers: [
    WorkspaceSchemaCardService,
    ToolIndexResolver,
    DefinedToolRegistryService,
    ToolExecutorService,
    RecordFilesResolverService,
    provideWorkspaceScopedRepository(FileEntity),
    ActionToolProvider,
    FrontComponentToolProvider,
    DatabaseToolProvider,
    LogicFunctionToolProvider,
    McpToolProvider,
    WorkflowToolProvider,
    {
      provide: TOOL_PROVIDERS,
      useFactory: (
        actionProvider: ActionToolProvider,
        databaseProvider: DatabaseToolProvider,
        logicFunctionProvider: LogicFunctionToolProvider,
        workflowProvider: WorkflowToolProvider,
        frontComponentProvider: FrontComponentToolProvider,
        mcpProvider: McpToolProvider,
      ) => [
        actionProvider,
        databaseProvider,
        logicFunctionProvider,
        workflowProvider,
        frontComponentProvider,
        mcpProvider,
      ],
      inject: [
        ActionToolProvider,
        DatabaseToolProvider,
        LogicFunctionToolProvider,
        WorkflowToolProvider,
        FrontComponentToolProvider,
        McpToolProvider,
      ],
    },
    ToolRegistryService,
  ],
  exports: [ToolRegistryService, WorkspaceSchemaCardService],
})
export class ToolProviderModule {}
