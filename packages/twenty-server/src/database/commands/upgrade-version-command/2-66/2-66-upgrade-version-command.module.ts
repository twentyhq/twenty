import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { InboxRenameMigrationService } from 'src/database/commands/upgrade-version-command/2-66/services/inbox-rename-migration.service';
import { AddAiChatChannelAndRecordLinkCommandMenuItemsCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796028895963-add-ai-chat-channel-and-record-link-command-menu-items.command';
import { AddDirectMessagesNavigationMenuSectionCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796046537661-add-direct-messages-navigation-menu-section.command';
import { HideChatShareAndSubscribeOnDirectMessagesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796047283717-hide-chat-share-and-subscribe-on-direct-messages.command';
import { MergeDuplicateCalendarEventsCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796033593774-merge-duplicate-calendar-events.command';
import { ConvertInboxViewsToListViewsCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796041499735-convert-inbox-views-to-list-views.command';
import { RemoveTwentyStandardApplicationRoleCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1795791151025-remove-twenty-standard-application-role.command';
import { SplitDeactivateWorkflowCommandByVersionOnScreenCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796128296136-split-deactivate-workflow-command-by-version-on-screen.command';
import { MoveAdminRoleToWorkspaceCustomApplicationCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796032929828-move-admin-role-to-workspace-custom-application.command';
import { OpenInboxThreadsInSplitViewCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796055106543-open-inbox-threads-in-split-view.command';
import { RenameAgentChatObjectsToInboxCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796058327987-rename-agent-chat-objects-to-inbox.command';
import { MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796139072228-move-marketplace-application-role-holders-to-cloned-roles.command';
import { ApplicationGrantRoleModule } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { AccessGroupComputationModule } from 'src/engine/permissions/internal/access-group/access-group-computation.module';
import { WorkspaceMetadataVersionModule } from 'src/engine/metadata-modules/workspace-metadata-version/workspace-metadata-version.module';
import { WorkspaceSchemaManagerModule } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    AccessGroupComputationModule,
    ApplicationGrantRoleModule,
    ApplicationModule,
    CoreEntityCacheModule,
    FeatureFlagModule,
    TypeOrmModule.forFeature([CalendarChannelEntity]),
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMetadataVersionModule,
    WorkspaceMigrationModule,
    WorkspaceSchemaManagerModule,
  ],
  providers: [
    RemoveTwentyStandardApplicationRoleCommand,
    AddAiChatChannelAndRecordLinkCommandMenuItemsCommand,
    MoveAdminRoleToWorkspaceCustomApplicationCommand,
    MergeDuplicateCalendarEventsCommand,
    HideChatShareAndSubscribeOnDirectMessagesCommand,
    AddDirectMessagesNavigationMenuSectionCommand,
    InboxRenameMigrationService,
    RenameAgentChatObjectsToInboxCommand,
    provideWorkspaceScopedRepository(CalendarChannelEntity),
    ConvertInboxViewsToListViewsCommand,
    OpenInboxThreadsInSplitViewCommand,
    SplitDeactivateWorkflowCommandByVersionOnScreenCommand,
    MoveMarketplaceApplicationRoleHoldersToClonedRolesCommand,
  ],
})
export class V2_66_UpgradeVersionCommandModule {}
