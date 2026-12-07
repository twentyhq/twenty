import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { AgentChatThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/agent-chat-thread.module';
import { SwitchAgentChatToRulesCommand } from 'src/engine/metadata-modules/ai/ai-chat/commands/switch-agent-chat-to-rules.command';
import { AgentChatRecordTargetsPathService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-record-targets-path.service';
import { AgentChatRuleAccessSwitchService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-rule-access-switch.service';
import { AgentChatShareCommandVisibilityService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-share-command-visibility.service';
import { AgentChatShareToParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-share-to-participant.service';
import { AgentChatThreadAccessModule } from 'src/engine/permissions/agent-chat-thread-access/agent-chat-thread-access.module';
import { PrivateRecordModule } from 'src/engine/permissions/private-record/private-record.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
@Module({
  imports: [
    AgentChatThreadAccessModule,
    AgentChatThreadModule,
    ApplicationModule,
    FeatureFlagModule,
    PrivateRecordModule,
    RecordShareModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    AgentChatRecordTargetsPathService,
    AgentChatRuleAccessSwitchService,
    AgentChatShareCommandVisibilityService,
    AgentChatShareToParticipantService,
    SwitchAgentChatToRulesCommand,
  ],
})
export class AgentChatAccessSwitchModule {}
