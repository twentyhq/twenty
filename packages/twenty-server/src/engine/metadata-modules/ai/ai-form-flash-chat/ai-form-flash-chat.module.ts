import { Module } from '@nestjs/common';

import { AiAgentExecutionModule } from 'src/engine/metadata-modules/ai/ai-agent-execution/ai-agent-execution.module';
import { FormFlashChatResolver } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/resolvers/form-flash-chat.resolver';
import { FormFlashChatService } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/services/form-flash-chat.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [AiAgentExecutionModule, PermissionsModule],
  providers: [FormFlashChatResolver, FormFlashChatService],
})
export class AiFormFlashChatModule {}
