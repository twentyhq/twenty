import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { FillMissingRunIdentitiesCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798200000000-fill-missing-run-identities.command';
import { BackfillOAuthClientGrantRolesCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798564042398-backfill-oauth-client-grant-roles.command';
import { HideInboxThreadLastMessageSenderViewFieldsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798537010777-hide-inbox-thread-last-message-sender-view-fields.command';
import { BackfillOAuthApplicationLogosCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798548373000-backfill-oauth-application-logos.command';
import { UpdateInboxObjectLabelsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798553622962-update-inbox-object-labels.command';
import { CreateItemPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798559772553-create-item-permission-flags.command';
import { GateWorkflowCommandsOnActionsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798563000000-gate-workflow-commands-on-actions.command';
import { AddFunctionsToAutomationsNavigationCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798575501714-add-functions-to-automations-navigation.command';
import { AddChangeRecordAvatarCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798622196188-add-change-record-avatar-command-menu-item.command';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApplicationEntity]),
    ApplicationModule,
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    FillMissingRunIdentitiesCommand,
    BackfillOAuthClientGrantRolesCommand,
    HideInboxThreadLastMessageSenderViewFieldsCommand,
    BackfillOAuthApplicationLogosCommand,
    UpdateInboxObjectLabelsCommand,
    CreateItemPermissionFlagsCommand,
    GateWorkflowCommandsOnActionsCommand,
    AddFunctionsToAutomationsNavigationCommand,
    AddChangeRecordAvatarCommandMenuItemCommand,
    provideWorkspaceScopedRepository(ApplicationEntity),
  ],
})
export class V2_77_UpgradeVersionCommandModule {}
