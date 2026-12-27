import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationGrantRoleLookupModule } from 'src/engine/core-modules/application/application-grant-role-lookup/application-grant-role-lookup.module';
import { ToolProviderModule } from 'src/engine/core-modules/tool-provider/tool-provider.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AiAgentExecutionModule } from 'src/engine/metadata-modules/ai/ai-agent-execution/ai-agent-execution.module';
import { AiBillingModule } from 'src/engine/metadata-modules/ai/ai-billing/ai-billing.module';
import { InboxStreamStateModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-stream-state.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { SettingsFormAiResolver } from 'src/engine/metadata-modules/ai/ai-settings-form/resolvers/settings-form-ai.resolver';
import { SettingsFormAiService } from 'src/engine/metadata-modules/ai/ai-settings-form/services/settings-form-ai.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [
    AgentHistoryModule,
    AiAgentExecutionModule,
    AiBillingModule,
    ApplicationGrantRoleLookupModule,
    InboxStreamStateModule,
    PermissionsModule,
    ToolProviderModule,
    TypeOrmModule.forFeature([WorkspaceEntity]),
  ],
  providers: [SettingsFormAiResolver, SettingsFormAiService],
})
export class AiSettingsFormModule {}
