import { InboxThreadAccessModule } from 'src/engine/permissions/inbox-thread-access/inbox-thread-access.module';
import { InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { InboxParticipantWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-participant-writer.service';
import { InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { InboxAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-participation.service';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TypeORMModule } from 'src/database/typeorm/typeorm.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { InboxThreadLifecycleModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread-lifecycle.module';
import { EndInboxChannelSnoozeJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-channel-snooze.job';
import { EndInboxThreadSnoozeJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-thread-snooze.job';
import { MoveDeletedInboxChannelThreadsJob } from 'src/engine/metadata-modules/ai/ai-chat/jobs/move-deleted-inbox-channel-threads.job';
import { InboxChannelMetadataSyncListener } from 'src/engine/metadata-modules/ai/ai-chat/listeners/inbox-channel-metadata-sync.listener';
import { InboxAssistantPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-policy.service';
import { InboxChannelAccessModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-channel-access.module';
import { InboxChannelSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-sharing.service';
import { InboxChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel.service';
import { InboxChannelThreadsService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-threads.service';
import { InboxDirectMessageIdentityService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-direct-message-identity.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadParticipantEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant-event.service';
import { InboxThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant.service';
import { InboxThreadTargetService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-target.service';
import { InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxThreadLastMessageTextService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-last-message-text.service';
import { AgentInboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox.service';
import { InboxChannelModule } from 'src/engine/metadata-modules/inbox-channel/inbox-channel.module';
import { InboxChannelRoleEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel-role.entity';
import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

// separate from AiChatModule so workflow actions can message members' chats
// without its streaming, tool and workflow dependencies
@Module({
  imports: [
    CacheLockModule,
    InboxChannelAccessModule,
    InboxChannelModule,
    InboxThreadAccessModule,
    InboxThreadLifecycleModule,
    AgentHistoryModule,
    CoreEntityCacheModule,
    PermissionsModule,
    TypeORMModule,
    TypeOrmModule.forFeature([
      UserWorkspaceEntity,
      InboxChannelEntity,
      InboxChannelRoleEntity,
      RoleEntity,
    ]),
    UserWorkspaceModule,
    WorkspaceCacheModule,
  ],
  providers: [
    InboxAssistantParticipationService,
    InboxDeliveryService,
    InboxParticipantWriterService,

    InboxAssistantPolicyService,
    InboxChannelMetadataSyncListener,
    InboxThreadAccessService,
    InboxChannelService,
    InboxChannelSharingService,
    InboxChannelThreadsService,
    InboxDirectMessageIdentityService,
    InboxSharingService,
    InboxThreadParticipantEventService,
    InboxThreadParticipantService,
    InboxThreadService,
    InboxThreadTargetService,
    InboxThreadTriageService,
    AgentInboxService,
    InboxThreadLastMessageTextService,
    EndInboxChannelSnoozeJob,
    EndInboxThreadSnoozeJob,
    MoveDeletedInboxChannelThreadsJob,
    provideWorkspaceScopedRepository(InboxChannelEntity),
    provideWorkspaceScopedRepository(InboxChannelRoleEntity),
    provideWorkspaceScopedRepository(RoleEntity),
  ],
  exports: [
    InboxChannelAccessModule,
    InboxAssistantParticipationService,
    InboxDeliveryService,
    InboxAssistantPolicyService,
    InboxThreadAccessService,
    InboxChannelService,
    InboxChannelSharingService,
    InboxChannelThreadsService,
    InboxDirectMessageIdentityService,
    InboxSharingService,
    InboxThreadParticipantService,
    InboxThreadService,
    InboxThreadTargetService,
    InboxThreadTriageService,
    AgentInboxService,
    InboxThreadLastMessageTextService,
  ],
})
export class InboxThreadModule {}
