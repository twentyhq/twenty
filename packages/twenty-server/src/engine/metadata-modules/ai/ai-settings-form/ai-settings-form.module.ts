import { Module } from '@nestjs/common';

import { AiAgentExecutionModule } from 'src/engine/metadata-modules/ai/ai-agent-execution/ai-agent-execution.module';
import { SettingsFormAiResolver } from 'src/engine/metadata-modules/ai/ai-settings-form/resolvers/settings-form-ai.resolver';
import { SettingsFormAiService } from 'src/engine/metadata-modules/ai/ai-settings-form/services/settings-form-ai.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [AiAgentExecutionModule, PermissionsModule],
  providers: [SettingsFormAiResolver, SettingsFormAiService],
})
export class AiSettingsFormModule {}
