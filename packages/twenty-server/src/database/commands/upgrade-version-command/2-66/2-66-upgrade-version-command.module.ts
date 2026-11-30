import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddAiChatChannelAndRecordLinkCommandMenuItemsCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796028895963-add-ai-chat-channel-and-record-link-command-menu-items.command';
import { AddDirectMessagesNavigationMenuSectionCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796046537661-add-direct-messages-navigation-menu-section.command';
import { HideChatShareAndSubscribeOnDirectMessagesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796047283717-hide-chat-share-and-subscribe-on-direct-messages.command';
import { HideChatStatusCommandsOnDirectMessagesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796058181555-hide-chat-status-commands-on-direct-messages.command';
import { MergeDuplicateCalendarEventsCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796033593774-merge-duplicate-calendar-events.command';
import { ConvertInboxViewsToListViewsCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796041499735-convert-inbox-views-to-list-views.command';
import { RemoveTwentyStandardApplicationRoleCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1795791151025-remove-twenty-standard-application-role.command';
import { MoveAdminRoleToWorkspaceCustomApplicationCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796032929828-move-admin-role-to-workspace-custom-application.command';
import { ApplicationGrantRoleModule } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { WorkspaceMetadataVersionModule } from 'src/engine/metadata-modules/workspace-metadata-version/workspace-metadata-version.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationGrantRoleModule,
    ApplicationModule,
    TypeOrmModule.forFeature([CalendarChannelEntity]),
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMetadataVersionModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    RemoveTwentyStandardApplicationRoleCommand,
    AddAiChatChannelAndRecordLinkCommandMenuItemsCommand,
    MoveAdminRoleToWorkspaceCustomApplicationCommand,
    MergeDuplicateCalendarEventsCommand,
    HideChatShareAndSubscribeOnDirectMessagesCommand,
    AddDirectMessagesNavigationMenuSectionCommand,
    HideChatStatusCommandsOnDirectMessagesCommand,
    provideWorkspaceScopedRepository(CalendarChannelEntity),
    ConvertInboxViewsToListViewsCommand,
  ],
})
export class V2_66_UpgradeVersionCommandModule {}
