import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { AgentChatThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread.module';
import { SwitchAgentChatAccessCommand } from 'src/engine/metadata-modules/ai/ai-chat/commands/switch-agent-chat-access.command';
import { AgentChatParticipantToShareService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-participant-to-share.service';
import { AgentChatRuleAccessSwitchService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-rule-access-switch.service';
import { AgentChatShareToParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-share-to-participant.service';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { AgentChatThreadAccessModule } from 'src/engine/permissions/agent-chat-thread-access/agent-chat-thread-access.module';
import { PrivateRecordModule } from 'src/engine/permissions/private-record/private-record.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    AgentChatThreadAccessModule,
    AgentChatThreadModule,
    AgentHistoryModule,
    FeatureFlagModule,
    PrivateRecordModule,
    RecordShareModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
  ],
  providers: [
    AgentChatParticipantToShareService,
    AgentChatRuleAccessSwitchService,
    AgentChatShareToParticipantService,
    SwitchAgentChatAccessCommand,
  ],
  exports: [AgentChatRuleAccessSwitchService],
})
export class AgentChatAccessSwitchModule {}
